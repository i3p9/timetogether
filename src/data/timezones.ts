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
