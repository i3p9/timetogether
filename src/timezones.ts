// Compat shim: preserves the v1 surface (`TIMEZONE_DATA`, `searchTimezones`,
// `getUniqueTimezones`) on top of the new `src/data/timezones` module. Phase 2
// will rewrite the search UI against `TimezoneRecord` directly and this file
// will be retired.

import type { TimezoneData } from "./types";
import { TIMEZONE_RECORDS } from "./data/timezones";
import type { TimezoneRecord } from "./data/types";

export type { TimezoneData };

function fold(s: string): string {
	return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function recordToData(r: TimezoneRecord): TimezoneData {
	const terms = new Set<string>();
	const add = (s: string | undefined | null) => {
		if (!s) return;
		terms.add(s.toLowerCase());
		const folded = fold(s);
		if (folded !== s.toLowerCase()) terms.add(folded);
	};
	add(r.city);
	add(r.country);
	add(r.countryCode);
	add(r.alternativeName);
	for (const c of r.mainCities) add(c);
	return {
		id: r.id,
		city: r.city,
		region: r.country,
		country: r.country,
		searchTerms: [...terms],
		displayName: r.displayName,
	};
}

export const TIMEZONE_DATA: TimezoneData[] = TIMEZONE_RECORDS.map(recordToData);

export function searchTimezones(query: string): TimezoneData[] {
	const searchTerm = fold(query.trim());
	if (!searchTerm) return TIMEZONE_DATA.slice(0, 50);

	const results = TIMEZONE_DATA.filter(
		(tz) =>
			tz.searchTerms.some((term) => term.includes(searchTerm)) ||
			fold(tz.city).includes(searchTerm) ||
			fold(tz.country).includes(searchTerm) ||
			fold(tz.displayName).includes(searchTerm)
	);

	return results
		.sort((a, b) => {
			const aExact =
				a.searchTerms.includes(searchTerm) || fold(a.city) === searchTerm;
			const bExact =
				b.searchTerms.includes(searchTerm) || fold(b.city) === searchTerm;
			if (aExact && !bExact) return -1;
			if (!aExact && bExact) return 1;
			return a.displayName.localeCompare(b.displayName);
		})
		.slice(0, 20);
}

export function getUniqueTimezones(): TimezoneData[] {
	const seen = new Set<string>();
	return TIMEZONE_DATA.filter((tz) => {
		if (seen.has(tz.id)) return false;
		seen.add(tz.id);
		return true;
	});
}
