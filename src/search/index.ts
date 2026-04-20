import type { TimezoneRecord } from "../data/types";
import { TIMEZONE_RECORDS, getTimezoneRecord } from "../data/timezones";
import { loadCities } from "../data/cities";

export interface SearchResult {
	record: TimezoneRecord;
	/** The label that matched — canonical city for tz entries, city name for city entries. */
	label: string;
	/** Paired with `label`: [start, endExclusive, ...] char ranges to highlight. */
	ranges: number[];
	/** Lowered means better. Opaque to callers — only used for stable sort. */
	score: number;
}

export interface SearchEngine {
	query(needle: string, limit?: number): SearchResult[];
}

type Entry = {
	iana: string;
	label: string;
	haystack: string;
	record: TimezoneRecord;
	kind: "tz" | "city";
	pop: number;
};

let cached: Promise<SearchEngine> | null = null;

export function createSearch(): Promise<SearchEngine> {
	if (!cached) cached = build();
	return cached;
}

async function build(): Promise<SearchEngine> {
	const [{ default: uFuzzy }, cities] = await Promise.all([
		import("@leeoniya/ufuzzy"),
		loadCities(),
	]);

	const entries: Entry[] = [];

	// Drop alias records that duplicate their canonical's (city, country) — e.g.
	// `Asia/Dacca` and `America/Fort_Wayne` add nothing searchable over their
	// canonicals. Aliases with independent identity (Atlantic/Reykjavik under
	// canonical Africa/Abidjan) have distinct (city, country) and stay.
	const canonicalByCityCountry = new Map<string, string>();
	for (const r of TIMEZONE_RECORDS) {
		if (r.id !== r.canonicalId) continue;
		canonicalByCityCountry.set(
			`${r.city.toLowerCase()}::${r.country.toLowerCase()}`,
			r.id
		);
	}
	const searchable = TIMEZONE_RECORDS.filter((r) => {
		if (r.id === r.canonicalId) return true;
		const key = `${r.city.toLowerCase()}::${r.country.toLowerCase()}`;
		return canonicalByCityCountry.get(key) !== r.canonicalId;
	});
	for (const r of searchable) {
		const parts = [
			r.city,
			r.country,
			r.countryCode,
			r.alternativeName,
			...r.mainCities,
			r.id,
		].filter(Boolean);
		entries.push({
			iana: r.id,
			label: r.city,
			haystack: parts.join(" · "),
			record: r,
			kind: "tz",
			pop: 0,
		});
	}

	const seenCityKey = new Set<string>();
	for (const c of cities) {
		const rec = getTimezoneRecord(c.timezone);
		if (!rec) continue;
		// Skip city entries that duplicate the tz record's canonical city or
		// anything already in `mainCities` — the tz entry will cover them.
		const lower = c.ascii.toLowerCase();
		if (lower === rec.city.toLowerCase()) continue;
		if (rec.mainCities.some((m) => m.toLowerCase() === lower)) continue;
		const key = `${c.timezone}::${lower}`;
		if (seenCityKey.has(key)) continue;
		seenCityKey.add(key);
		const parts = [c.name, c.country, c.countryCode, c.province].filter(
			Boolean
		);
		entries.push({
			iana: c.timezone,
			label: c.name,
			haystack: parts.join(" · "),
			record: rec,
			kind: "city",
			pop: c.pop || 0,
		});
	}

	const haystack = entries.map((e) => uFuzzy.latinize(e.haystack));
	const uf = new uFuzzy({
		// single-char typo tolerance within each term
		intraMode: 1,
		intraIns: 1,
		intraSub: 1,
		intraTrn: 1,
		intraDel: 1,
	});

	return {
		query(needle, limit = 20) {
			const trimmed = needle.trim();
			if (!trimmed) {
				// Empty query: surface the tz entries ordered by population of canonical city.
				// Use rawOffsetInMinutes as a stable fallback ordering.
				return TIMEZONE_RECORDS.slice(0, limit).map((record) => ({
					record,
					label: record.city,
					ranges: [],
					score: 0,
				}));
			}

			const latin = uFuzzy.latinize(trimmed);
			const [idxs, rawInfo, rawOrder] = uf.search(haystack, latin, 1);
			if (!idxs) return [];

			let info = rawInfo;
			let order = rawOrder;

			// uFuzzy returns FilteredResult (idxs only, null info/order) for
			// multi-term needles where the filter pass matched but scoring was
			// skipped. Re-run info+sort manually so we still get highlights.
			if (!info || !order) {
				info = uf.info(idxs, haystack, latin);
				order = uf.sort(info, haystack, latin);
			}

			const out: SearchResult[] = [];
			const seen = new Set<string>();

			for (let rank = 0; rank < order.length && out.length < limit; rank++) {
				const infoIdx = order[rank];
				const entryIdx = info.idx[infoIdx];
				const entry = entries[entryIdx];
				if (seen.has(entry.iana)) continue;
				seen.add(entry.iana);
				out.push({
					record: entry.record,
					label: entry.label,
					ranges: labelRanges(entry, info.ranges[infoIdx]),
					score: rank,
				});
			}

			return out;
		},
	};
}

/**
 * uFuzzy ranges point into the full haystack string ("Dhaka · Bangladesh · …").
 * Our UI only shows the label ("Dhaka"), so clip ranges to the label prefix and
 * drop any that fall past it.
 */
function labelRanges(entry: Entry, ranges: number[]): number[] {
	if (ranges.length === 0) return [];
	const labelLen = entry.label.length;
	const out: number[] = [];
	for (let i = 0; i < ranges.length; i += 2) {
		const start = ranges[i];
		const end = ranges[i + 1];
		if (start >= labelLen) break;
		out.push(start, Math.min(end, labelLen));
	}
	return out;
}
