// SQLite through libSQL: a local file in development and tests, Turso in production
// (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN). Every query is async because Turso is over the network.
// Plain TypeScript (erasable syntax only) so `node --test` can import it directly.
import type { Client, InValue, ResultSet } from '@libsql/client';
import { createClient as remoteClient } from '@libsql/client/web';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const MIGRATIONS: string[] = [
	// 1: core schema
	`
	CREATE TABLE users (
		id TEXT PRIMARY KEY,
		phone TEXT NOT NULL UNIQUE,
		first_name TEXT NOT NULL,
		gender TEXT NOT NULL CHECK (gender IN ('f','m','x')),
		lang TEXT NOT NULL DEFAULT 'en',
		university TEXT,
		photo TEXT,
		prompts TEXT NOT NULL DEFAULT '[]',
		phone_verified_at TEXT NOT NULL,
		student_verified_at TEXT,
		student_check TEXT,
		gender_checked INTEGER NOT NULL DEFAULT 0,
		banned_at TEXT,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE TABLE otp (
		phone TEXT PRIMARY KEY,
		code_hash TEXT NOT NULL,
		expires_at TEXT NOT NULL,
		attempts INTEGER NOT NULL DEFAULT 0,
		sent_at TEXT NOT NULL,
		pending TEXT NOT NULL DEFAULT '{}'
	);
	CREATE TABLE sessions (
		id TEXT PRIMARY KEY,
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		expires_at TEXT NOT NULL
	);
	CREATE TABLE profiles (
		user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
		budget_max INTEGER,
		university TEXT,
		districts TEXT NOT NULL DEFAULT '[]',
		move_in TEXT,
		ikamet_need TEXT CHECK (ikamet_need IN ('yes','no','unsure')),
		women_only_pref INTEGER NOT NULL DEFAULT 0,
		facts TEXT NOT NULL DEFAULT '{}',
		updated_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE TABLE listings (
		id TEXT PRIMARY KEY,
		kind TEXT NOT NULL CHECK (kind IN ('room','team')),
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','filled','removed','hidden')),
		district TEXT NOT NULL,
		neighborhood TEXT,
		exact_address TEXT,
		university TEXT,
		commute_min INTEGER,
		rent_share INTEGER NOT NULL,
		deposit INTEGER,
		bills_mode TEXT NOT NULL DEFAULT 'extra' CHECK (bills_mode IN ('included','extra')),
		bills_est INTEGER,
		move_in TEXT NOT NULL,
		min_stay_months INTEGER,
		ikamet TEXT CHECK (ikamet IN ('lease','taahhut','no')),
		women_only INTEGER NOT NULL DEFAULT 0,
		verified_women_only INTEGER NOT NULL DEFAULT 0,
		team_size INTEGER,
		facts TEXT NOT NULL DEFAULT '{}',
		people TEXT NOT NULL DEFAULT '[]',
		note TEXT,
		video_checked_at TEXT,
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		updated_at TEXT NOT NULL DEFAULT (datetime('now')),
		filled_at TEXT,
		CHECK (kind = 'team' OR ikamet IS NOT NULL)
	);
	CREATE INDEX listings_active ON listings(status, kind, created_at);
	CREATE TABLE photos (
		id TEXT PRIMARY KEY,
		listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
		idx INTEGER NOT NULL,
		file TEXT NOT NULL,
		w INTEGER NOT NULL,
		h INTEGER NOT NULL,
		label TEXT
	);
	CREATE TABLE requests (
		id TEXT PRIMARY KEY,
		listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
		from_user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		intro TEXT NOT NULL,
		status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','seen','accepted','declined','withdrawn','filled')),
		decline_reason TEXT,
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		seen_at TEXT,
		decided_at TEXT,
		UNIQUE (listing_id, from_user)
	);
	CREATE TABLE share_targets (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		code TEXT NOT NULL UNIQUE,
		name TEXT NOT NULL,
		kind TEXT NOT NULL CHECK (kind IN ('whatsapp','telegram','other')),
		lang TEXT NOT NULL DEFAULT 'en',
		active INTEGER NOT NULL DEFAULT 1
	);
	CREATE TABLE shares (
		listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
		target_id INTEGER NOT NULL REFERENCES share_targets(id),
		posted_at TEXT NOT NULL DEFAULT (datetime('now')),
		by_user TEXT,
		PRIMARY KEY (listing_id, target_id)
	);
	CREATE TABLE views (
		listing_id TEXT NOT NULL,
		visitor TEXT NOT NULL,
		target_code TEXT,
		day TEXT NOT NULL,
		PRIMARY KEY (listing_id, visitor, day)
	);
	CREATE TABLE reports (
		id TEXT PRIMARY KEY,
		reporter_user TEXT,
		reporter_visitor TEXT,
		listing_id TEXT,
		user_id TEXT,
		reason TEXT NOT NULL,
		note TEXT,
		status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','warned','hidden','banned','dismissed')),
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		acted_at TEXT,
		acted_by TEXT
	);
	CREATE TABLE blocks (
		blocker TEXT NOT NULL,
		blocked TEXT NOT NULL,
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		PRIMARY KEY (blocker, blocked)
	);
	CREATE TABLE saved_searches (
		id TEXT PRIMARY KEY,
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		query TEXT NOT NULL,
		channel TEXT NOT NULL,
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		last_sent_at TEXT
	);
	CREATE TABLE outbox (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		channel TEXT NOT NULL,
		to_addr TEXT NOT NULL,
		kind TEXT NOT NULL,
		body TEXT NOT NULL,
		status TEXT NOT NULL DEFAULT 'queued',
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		sent_at TEXT,
		error TEXT
	);
	CREATE TABLE found_events (
		id TEXT PRIMARY KEY,
		user_id TEXT NOT NULL,
		listing_id TEXT,
		request_id TEXT,
		matched_user TEXT,
		elsewhere INTEGER NOT NULL DEFAULT 0,
		lease_end TEXT,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE TABLE student_docs (
		id TEXT PRIMARY KEY,
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		file TEXT,
		university TEXT,
		status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		reviewed_at TEXT,
		reviewed_by TEXT
	);
	`,
	// 2: alert address (email) and the 48 h host nudge
	`
	ALTER TABLE saved_searches ADD COLUMN to_addr TEXT;
	ALTER TABLE requests ADD COLUMN nudged_at TEXT;
	`,
	// 3: images live in the database, because serverless hosts have no lasting disk.
	// Room photos are served at /media; student documents (docs/...) only to operators.
	`
	CREATE TABLE media (
		name TEXT PRIMARY KEY,
		type TEXT NOT NULL,
		data BLOB NOT NULL,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	`,
	// 4: getting around, from Google Maps (src/lib/server/maps.ts). lat/lng stay private, like the address.
	`
	ALTER TABLE listings ADD COLUMN lat REAL;
	ALTER TABLE listings ADD COLUMN lng REAL;
	CREATE TABLE listing_places (
		listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
		kind TEXT NOT NULL CHECK (kind IN ('marmaray','metro','metrobus','tram','ferry','university')),
		name TEXT NOT NULL,
		minutes INTEGER NOT NULL,
		meters INTEGER NOT NULL,
		mode TEXT NOT NULL CHECK (mode IN ('walk','transit')),
		computed_at TEXT NOT NULL DEFAULT (datetime('now')),
		PRIMARY KEY (listing_id, kind)
	);
	CREATE TABLE geo_cache (
		key TEXT PRIMARY KEY,
		value TEXT NOT NULL,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	`,
	// 5: Telegram login and messages (removed in 6).
	`
	CREATE TABLE telegram_links (
		phone TEXT PRIMARY KEY,
		chat_id TEXT NOT NULL,
		tg_user_id TEXT NOT NULL,
		linked_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE TABLE tg_tokens (
		token TEXT PRIMARY KEY,
		phone TEXT NOT NULL,
		chat_id TEXT,
		expires_at TEXT NOT NULL
	);
	`,
	// 6: Telegram login removed (Aryan, 2026-12-16: WhatsApp only, +90 numbers only).
	`
	DROP TABLE IF EXISTS tg_tokens;
	DROP TABLE IF EXISTS telegram_links;
	`,
	// 7: Sign in with Google. A Google account has no phone yet: users.phone holds 'google:<sub>' as a
	// unique placeholder until the phone step exists (see hasPhone in auth.ts); nothing shows it.
	`
	ALTER TABLE users ADD COLUMN email TEXT;
	ALTER TABLE users ADD COLUMN google_sub TEXT;
	CREATE UNIQUE INDEX users_google_sub ON users(google_sub);
	CREATE TABLE google_pending (
		token TEXT PRIMARY KEY,
		sub TEXT NOT NULL,
		email TEXT NOT NULL,
		name TEXT NOT NULL,
		expires_at TEXT NOT NULL
	);
	`,
	// 8: Rooms the team posts for their owner (claims.ts): hidden until the owner claims them.
	`
	ALTER TABLE listings ADD COLUMN claim_hash TEXT;
	ALTER TABLE listings ADD COLUMN claim_expires TEXT;
	CREATE UNIQUE INDEX listings_claim ON listings(claim_hash);
	`,
	// 9: The chat (chat.ts, PLAN 4.1). A request is one chat; its intro is the first message. A 'number'
	// message says "wants to continue on WhatsApp" and never holds the number itself.
	`
	CREATE TABLE messages (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		request_id TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
		sender TEXT NOT NULL,
		kind TEXT NOT NULL DEFAULT 'text' CHECK (kind IN ('text','number')),
		body TEXT NOT NULL DEFAULT '',
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE INDEX messages_chat ON messages(request_id, id);
	CREATE TABLE chat_members (
		request_id TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
		user_id TEXT NOT NULL,
		read_id INTEGER NOT NULL DEFAULT 0,
		told_id INTEGER NOT NULL DEFAULT 0,
		seen_at TEXT,
		whatsapp TEXT,
		PRIMARY KEY (request_id, user_id)
	);
	CREATE INDEX chat_members_user ON chat_members(user_id);
	INSERT INTO messages (request_id, sender, body, created_at) SELECT id, from_user, intro, created_at FROM requests ORDER BY created_at;
	INSERT INTO chat_members (request_id, user_id) SELECT id, from_user FROM requests;
	INSERT INTO chat_members (request_id, user_id) SELECT r.id, l.user_id FROM requests r JOIN listings l ON l.id = r.listing_id;
	ALTER TABLE reports ADD COLUMN chat TEXT;
	`
];

export type Arg = InValue;
export type Row = Record<string, unknown>;

let instance: Promise<Client> | null = null;
const ready = new WeakMap<Client, Promise<void>>();

export function dataDir(): string {
	return process.env.DATA_DIR || './data';
}

export function dbUrl(): string {
	if (process.env.TURSO_DATABASE_URL) return process.env.TURSO_DATABASE_URL;
	// Serverless disks are wiped between requests: refuse to run there on a local file.
	if (process.env.VERCEL) throw new Error('TURSO_DATABASE_URL is not set. Connect a Turso database to this Vercel project.');
	return 'file:' + resolve(dataDir(), 'hamkhooneh.db');
}

const fileClients = new WeakSet<Client>();
const isMemory = new WeakSet<Client>();

export async function openDb(url: string = dbUrl()): Promise<Client> {
	// Turso over HTTP: no native module, so nothing to bundle or load on a serverless host.
	if (url !== ':memory:' && !url.startsWith('file:')) return remoteClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
	// The native SQLite binding loads only for a local file or in-memory tests.
	const { createClient } = await import('@libsql/client');
	if (url === ':memory:') {
		const m = createClient({ url, concurrency: 1 });
		isMemory.add(m);
		return m;
	}
	mkdirSync(join(url.slice(5), '..'), { recursive: true });
	// One connection for a local file, so the pragmas below hold for every query.
	const c = createClient({ url, concurrency: 1 });
	fileClients.add(c);
	return c;
}

async function prepare(c: Client): Promise<void> {
	if (fileClients.has(c)) {
		// WAL plus a busy wait, because the e2e helper writes to the same file.
		await c.execute('PRAGMA journal_mode = WAL');
		await c.execute('PRAGMA busy_timeout = 3000');
	}
	// A local connection needs foreign keys switched on. Over HTTP each statement may run on its
	// own connection, so code never relies on cascades (see deleteAccount).
	if (fileClients.has(c) || isMemory.has(c)) await c.execute('PRAGMA foreign_keys = ON');
	await migrate(c);
}

// The schema version lives in a table, not PRAGMA user_version, so it works the same on Turso.
async function version(c: Client): Promise<number> {
	await c.execute('CREATE TABLE IF NOT EXISTS schema_version (v INTEGER NOT NULL)');
	let rs = await c.execute('SELECT v FROM schema_version');
	if (!rs.rows.length) {
		// Databases made before this table kept the version in PRAGMA user_version.
		let legacy = 0;
		try {
			legacy = Number((await c.execute('PRAGMA user_version')).rows[0]?.[0] ?? 0);
		} catch {
			legacy = 0;
		}
		await c.execute({ sql: 'INSERT INTO schema_version (v) SELECT ? WHERE NOT EXISTS (SELECT 1 FROM schema_version)', args: [legacy] });
		rs = await c.execute('SELECT v FROM schema_version');
	}
	return Number(rs.rows[0][0]);
}

export function statements(sql: string): string[] {
	return sql
		.split(/;\s*(?:\n|$)/)
		.map((s) => s.trim())
		.filter(Boolean);
}

export async function migrate(c: Client): Promise<void> {
	for (let v = await version(c); v < MIGRATIONS.length; v = await version(c)) {
		try {
			// One write batch is one transaction: the migration and its version bump land together.
			await c.batch([...statements(MIGRATIONS[v]), { sql: 'UPDATE schema_version SET v = ? WHERE v = ?', args: [v + 1, v] }], 'write');
		} catch (e) {
			// Two cold starts can race: if the other one finished this step, carry on.
			if ((await version(c)) > v) continue;
			throw e;
		}
	}
}

export async function db(): Promise<Client> {
	if (!instance) {
		instance = openDb();
		instance.catch(() => (instance = null));
	}
	const c = await instance;
	if (!ready.has(c)) {
		const p = prepare(c);
		ready.set(c, p);
		p.catch(() => ready.delete(c));
	}
	await ready.get(c);
	return c;
}

// For tests: point the module at a fresh database.
export function useDb(c: Client): void {
	instance = Promise.resolve(c);
}

function rows(rs: ResultSet): Row[] {
	return rs.rows.map((r) => Object.fromEntries(rs.columns.map((name, i) => [name, r[i]])));
}

export async function one(sql: string, ...args: Arg[]): Promise<Row | undefined> {
	return rows(await (await db()).execute({ sql, args }))[0];
}

export async function all(sql: string, ...args: Arg[]): Promise<Row[]> {
	return rows(await (await db()).execute({ sql, args }));
}

export async function run(sql: string, ...args: Arg[]): Promise<{ changes: number; lastId: number }> {
	const rs = await (await db()).execute({ sql, args });
	return { changes: rs.rowsAffected, lastId: Number(rs.lastInsertRowid ?? 0) };
}

// Several writes as one transaction.
export async function batch(stmts: [string, ...Arg[]][]): Promise<{ changes: number; rows: Row[] }[]> {
	const out = await (await db()).batch(
		stmts.map(([sql, ...args]) => ({ sql, args })),
		'write'
	);
	return out.map((rs) => ({ changes: rs.rowsAffected, rows: rows(rs) }));
}
