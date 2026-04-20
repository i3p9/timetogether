import type { TimezoneRecord } from "./types";
import { TIMEZONE_RECORDS } from "./timezone-records.generated";

export type { TimezoneRecord };
export { TIMEZONE_RECORDS };

const byId = new Map<string, TimezoneRecord>();
for (const r of TIMEZONE_RECORDS) byId.set(r.id, r);

export function getTimezoneRecord(id: string): TimezoneRecord | undefined {
	return byId.get(id);
}

// Unique by canonical zone — useful for list UIs that don't want to show both
// `America/Los_Angeles` and `US/Pacific`.
export function getCanonicalTimezones(): readonly TimezoneRecord[] {
	const seen = new Set<string>();
	const out: TimezoneRecord[] = [];
	for (const r of TIMEZONE_RECORDS) {
		if (r.id !== r.canonicalId) continue;
		if (seen.has(r.canonicalId)) continue;
		seen.add(r.canonicalId);
		out.push(r);
	}
	return out;
}

/**
 * One record per distinct (city, country) pair. Collapses true-alias records
 * (Asia/Dacca, America/Fort_Wayne, Iceland, GB) onto the preferred id while
 * keeping "by-grouping" aliases like Atlantic/Reykjavik whose city/country
 * differ from their canonical.
 *
 * Preference order on collision: canonical id > Region/City-form id > rest.
 */
let searchableCache: readonly TimezoneRecord[] | null = null;
export function getSearchableTimezones(): readonly TimezoneRecord[] {
	if (searchableCache) return searchableCache;
	const rank = (r: TimezoneRecord): number => {
		if (r.id === r.canonicalId) return 0;
		if (r.id.includes("/")) return 1;
		return 2;
	};
	const best = new Map<string, TimezoneRecord>();
	for (const r of TIMEZONE_RECORDS) {
		const key = `${r.city.toLowerCase()}::${r.country.toLowerCase()}`;
		const existing = best.get(key);
		if (!existing || rank(r) < rank(existing)) best.set(key, r);
	}
	searchableCache = [...best.values()];
	return searchableCache;
}
