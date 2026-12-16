// Getting around: the Google pipeline against stubbed responses (no key, no network).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, useDb, run, all } from '../../src/lib/server/db.ts';
import { refreshPlaces } from '../../src/lib/server/maps.ts';
import { getListing, toPublic } from '../../src/lib/server/listings.ts';

before(async () => {
	useDb(await openDb(':memory:'));
	await run("INSERT INTO users (id, phone, first_name, gender, phone_verified_at) VALUES ('h', '+905320000000', 'Elif', 'f', datetime('now'))");
	await run("INSERT INTO listings (id, kind, user_id, district, neighborhood, exact_address, university, rent_share, move_in, ikamet) VALUES ('r1', 'room', 'h', 'Üsküdar', 'Altunizade', 'Kısıklı Cd. 10', 'Marmara University', 12000, '2027-02-01', 'lease')");
	process.env.GOOGLE_MAPS_API_KEY = 'test';
	const at = { lat: 41.02, lng: 29.04 };
	globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
		const url = String(input);
		const body = init?.body ? JSON.parse(String(init.body)) : null;
		const json = (v: unknown) => new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } });
		if (url.includes('geocode')) return json({ status: 'OK', results: [{ geometry: { location: at } }] });
		if (url.includes('searchNearby'))
			return json({
				places: [
					{ displayName: { text: 'Altunizade' }, location: { latitude: 41.021, longitude: 29.041 }, types: ['subway_station'] },
					{ displayName: { text: 'Altunizade Metrobüs' }, location: { latitude: 41.022, longitude: 29.042 }, types: ['bus_station'] },
					{ displayName: { text: 'Bir otobüs durağı' }, location: { latitude: 41.023, longitude: 29.043 }, types: ['bus_station'] },
					{ displayName: { text: 'Üsküdar' }, location: { latitude: 41.025, longitude: 29.015 }, types: ['train_station'] }
				]
			});
		if (url.includes('computeRouteMatrix')) {
			const n = body.destinations.length;
			const secs = body.travelMode === 'TRANSIT' ? [1500] : [480, 360, 2400].slice(0, n);
			return json(Array.from({ length: n }, (_, i) => ({ destinationIndex: i, duration: `${secs[i] ?? 600}s`, distanceMeters: 500 * (i + 1), condition: 'ROUTE_EXISTS' })));
		}
		throw new Error('unexpected ' + url);
	}) as typeof fetch;
});

test('a room gets real walking times, nearest first, and no plain bus stops', async () => {
	await refreshPlaces('r1');
	const rows = (await all('SELECT kind, name, minutes, mode FROM listing_places WHERE listing_id = ? ORDER BY mode DESC, minutes', 'r1')) as { kind: string; minutes: number; mode: string }[];
	assert.deepEqual(rows.map((r) => [r.kind, r.minutes, r.mode]), [['metrobus', 6, 'walk'], ['metro', 8, 'walk'], ['university', 25, 'transit']]);
	const pub = await toPublic((await getListing('r1'))!);
	assert.equal(pub.near[0].kind, 'metrobus');
	assert.ok(!('lat' in pub) && !('exact_address' in pub), 'the location stays private');
});

test('walks over 25 minutes are left out (Marmaray at 40 min here)', async () => {
	const rows = (await all("SELECT 1 FROM listing_places WHERE listing_id = 'r1' AND kind = 'marmaray'")) as unknown[];
	assert.equal(rows.length, 0);
});
