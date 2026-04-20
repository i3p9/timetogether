import {
	getSearchableTimezones,
	getTimezoneRecord,
} from "../data/timezones";
import { loadCities } from "../data/cities";
import type { TimezoneRecord } from "../data/types";

const R_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineKm(
	lat1: number,
	lon1: number,
	lat2: number,
	lon2: number
): number {
	const dLat = toRad(lat2 - lat1);
	const dLon = toRad(lon2 - lon1);
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(lat1)) *
			Math.cos(toRad(lat2)) *
			Math.sin(dLon / 2) ** 2;
	return 2 * R_KM * Math.asin(Math.sqrt(a));
}

/**
 * Offline nearest-timezone lookup. Scans TIMEZONE_RECORDS and the lazy-loaded
 * city list for the closest (lat, lon) and returns its canonical `TimezoneRecord`.
 *
 * Less accurate than polygon-based libraries (`tz-lookup`) near coastlines and
 * enclaves, but ~1 MB lighter and good enough for a "pick my city" flow.
 */
export async function findNearestTimezone(
	lat: number,
	lon: number
): Promise<TimezoneRecord | null> {
	let best: { record: TimezoneRecord; d: number } | null = null;

	for (const r of getSearchableTimezones()) {
		const d = haversineKm(lat, lon, r.lat, r.lon);
		if (!best || d < best.d) best = { record: r, d };
	}

	const cities = await loadCities();
	for (const c of cities) {
		const d = haversineKm(lat, lon, c.lat, c.lon);
		if (!best || d < best.d) {
			const record = getTimezoneRecord(c.timezone);
			if (record) best = { record, d };
		}
	}

	return best?.record ?? null;
}

export function getCurrentPosition(): Promise<GeolocationPosition> {
	return new Promise((resolve, reject) => {
		if (!("geolocation" in navigator)) {
			reject(new Error("Geolocation not supported"));
			return;
		}
		navigator.geolocation.getCurrentPosition(resolve, reject, {
			enableHighAccuracy: false,
			timeout: 10_000,
			maximumAge: 5 * 60_000,
		});
	});
}
