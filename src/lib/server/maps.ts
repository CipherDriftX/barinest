// Getting around, from Google Maps Platform (GOOGLE_MAPS_API_KEY): the room's private address is
// geocoded, the nearest station of each kind is found with Places (New), and real walking times come
// from the Routes API. Results are stored per room (listing_places), so each room costs Google calls
// once, when it is posted or edited. With no key, nothing is computed and nothing is shown: no guesses.
import { one, run, batch } from './db.ts';

export type Kind = 'marmaray' | 'metro' | 'metrobus' | 'tram' | 'ferry' | 'university';
export type Near = { kind: Kind; name: string; min: number; meters: number; mode: 'walk' | 'transit' };
type LatLng = { lat: number; lng: number };

const KEY = () => process.env.GOOGLE_MAPS_API_KEY ?? '';
const MAX_WALK_MIN = 25;
const TIMEOUT = 6000;

export function mapsReady(): boolean {
	return Boolean(KEY());
}

async function cached<T>(key: string, make: () => Promise<T | null>): Promise<T | null> {
	const hit = (await one('SELECT value FROM geo_cache WHERE key = ?', key)) as { value: string } | undefined;
	if (hit) return JSON.parse(hit.value) as T;
	const v = await make();
	if (v !== null) await run('INSERT OR REPLACE INTO geo_cache (key, value) VALUES (?, ?)', key, JSON.stringify(v));
	return v;
}

export async function geocode(address: string): Promise<LatLng | null> {
	if (!mapsReady() || !address.trim()) return null;
	return cached(`geo:${address.trim().toLowerCase()}`, async () => {
		const u = new URL('https://maps.googleapis.com/maps/api/geocode/json');
		u.searchParams.set('address', address);
		u.searchParams.set('region', 'tr');
		u.searchParams.set('components', 'country:TR');
		u.searchParams.set('key', KEY());
		const r = await fetch(u, { signal: AbortSignal.timeout(TIMEOUT) });
		const j = (await r.json()) as { status: string; results: { geometry: { location: LatLng } }[] };
		return j.status === 'OK' && j.results[0] ? j.results[0].geometry.location : null;
	});
}

type Place = { displayName?: { text: string }; location: { latitude: number; longitude: number }; types?: string[] };

async function nearbyStations(at: LatLng): Promise<Place[]> {
	const r = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
		method: 'POST',
		signal: AbortSignal.timeout(TIMEOUT),
		headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY(), 'X-Goog-FieldMask': 'places.displayName,places.location,places.types' },
		body: JSON.stringify({
			includedTypes: ['train_station', 'subway_station', 'light_rail_station', 'bus_station', 'ferry_terminal'],
			maxResultCount: 20,
			rankPreference: 'DISTANCE',
			languageCode: 'tr',
			locationRestriction: { circle: { center: { latitude: at.lat, longitude: at.lng }, radius: 2000 } }
		})
	});
	const j = (await r.json()) as { places?: Place[] };
	return j.places ?? [];
}

// Istanbul's commuter rail is Marmaray; buses count only when they are Metrobüs stops.
function kindOf(p: Place): Exclude<Kind, 'university'> | null {
	const t = p.types ?? [];
	const n = (p.displayName?.text ?? '').toLowerCase();
	if (n.includes('marmaray') || t.includes('train_station')) return 'marmaray';
	if (t.includes('subway_station')) return 'metro';
	if (t.includes('light_rail_station')) return 'tram';
	if (t.includes('ferry_terminal')) return 'ferry';
	if (t.includes('bus_station') && /metrob[uü]s/.test(n)) return 'metrobus';
	return null;
}

async function matrix(from: LatLng, to: LatLng[], mode: 'WALK' | 'TRANSIT'): Promise<({ s: number; m: number } | null)[]> {
	const r = await fetch('https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix', {
		method: 'POST',
		signal: AbortSignal.timeout(TIMEOUT),
		headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY(), 'X-Goog-FieldMask': 'destinationIndex,duration,distanceMeters,condition' },
		body: JSON.stringify({
			origins: [{ waypoint: { location: { latLng: { latitude: from.lat, longitude: from.lng } } } }],
			destinations: to.map((d) => ({ waypoint: { location: { latLng: { latitude: d.lat, longitude: d.lng } } } })),
			travelMode: mode
		})
	});
	const rows = (await r.json()) as { destinationIndex: number; duration?: string; distanceMeters?: number; condition?: string }[];
	const out: ({ s: number; m: number } | null)[] = to.map(() => null);
	if (!Array.isArray(rows)) return out;
	for (const e of rows) if (e.condition === 'ROUTE_EXISTS' && e.duration) out[e.destinationIndex] = { s: parseInt(e.duration, 10), m: e.distanceMeters ?? 0 };
	return out;
}

// Work out and store a room's walking times. Never throws: a failed lookup only means no section.
export async function refreshPlaces(listingId: string): Promise<void> {
	if (!mapsReady()) return;
	try {
		const l = (await one('SELECT exact_address, neighborhood, district, university FROM listings WHERE id = ?', listingId)) as
			| { exact_address: string | null; neighborhood: string | null; district: string; university: string | null }
			| undefined;
		if (!l) return;
		const address = [l.exact_address, l.neighborhood, l.district, 'İstanbul'].filter(Boolean).join(', ');
		const at = l.exact_address ? await geocode(address) : null;
		if (!at) {
			await run('DELETE FROM listing_places WHERE listing_id = ?', listingId);
			return;
		}
		const near = await computeNear(at, l.university);
		await batch([
			['UPDATE listings SET lat = ?, lng = ? WHERE id = ?', at.lat, at.lng, listingId],
			['DELETE FROM listing_places WHERE listing_id = ?', listingId],
			...near.map((n) => ['INSERT INTO listing_places (listing_id, kind, name, minutes, meters, mode) VALUES (?, ?, ?, ?, ?, ?)', listingId, n.kind, n.name, n.min, n.meters, n.mode] as [string, ...(string | number)[]])
		]);
	} catch (e) {
		console.error('places', listingId, e);
	}
}

export async function computeNear(at: LatLng, university: string | null): Promise<Near[]> {
	const best = new Map<Exclude<Kind, 'university'>, { name: string; at: LatLng }>();
	for (const p of await nearbyStations(at)) {
		const k = kindOf(p);
		if (k && !best.has(k)) best.set(k, { name: p.displayName?.text ?? '', at: { lat: p.location.latitude, lng: p.location.longitude } });
	}
	const kinds = [...best.keys()];
	const times = kinds.length ? await matrix(at, kinds.map((k) => best.get(k)!.at), 'WALK') : [];
	const out: Near[] = [];
	kinds.forEach((k, i) => {
		const t = times[i];
		if (t && t.s / 60 <= MAX_WALK_MIN) out.push({ kind: k, name: best.get(k)!.name, min: Math.max(1, Math.round(t.s / 60)), meters: t.m, mode: 'walk' });
	});
	out.sort((a, b) => a.min - b.min);
	if (university) {
		const u = await geocode(`${university}, İstanbul`);
		if (u) {
			const [t] = await matrix(at, [u], 'TRANSIT');
			if (t) out.push({ kind: 'university', name: university, min: Math.max(1, Math.round(t.s / 60)), meters: t.m, mode: 'transit' });
		}
	}
	return out;
}

// The labelled example rooms: computed once from their area, cached, and only with a key.
export async function exampleNear(area: string, university: string | null): Promise<Near[]> {
	if (!mapsReady()) return [];
	try {
		return (await cached(`ex:${area}:${university ?? ''}`, async () => {
			const at = await geocode(area);
			return at ? await computeNear(at, university) : null;
		})) ?? [];
	} catch {
		return [];
	}
}
