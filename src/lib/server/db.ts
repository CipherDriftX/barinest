// SQLite through Node's built-in driver: one file, no native build.
// Plain TypeScript (erasable syntax only) so `node --test` can import it directly.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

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
	`
];

let instance: DatabaseSync | null = null;

export function dataDir(): string {
	return process.env.DATA_DIR || './data';
}

export function openDb(file?: string): DatabaseSync {
	const path = file ?? join(dataDir(), 'hamkhooneh.db');
	if (path !== ':memory:') mkdirSync(join(path, '..'), { recursive: true });
	const db = new DatabaseSync(path);
	db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
	migrate(db);
	return db;
}

export function migrate(db: DatabaseSync): void {
	const row = db.prepare('PRAGMA user_version').get() as { user_version: number };
	for (let v = row.user_version; v < MIGRATIONS.length; v++) {
		db.exec('BEGIN');
		try {
			db.exec(MIGRATIONS[v]);
			db.exec(`PRAGMA user_version = ${v + 1}`);
			db.exec('COMMIT');
		} catch (e) {
			db.exec('ROLLBACK');
			throw e;
		}
	}
}

export function db(): DatabaseSync {
	if (!instance) instance = openDb();
	return instance;
}

// For tests: point the module at a fresh database.
export function useDb(d: DatabaseSync): void {
	instance = d;
}
