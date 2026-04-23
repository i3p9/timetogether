import { describe, expect, it } from "vitest";
import { getTimezoneRecord, TIMEZONE_RECORDS } from "./timezones";
import { searchTimezones, TIMEZONE_DATA } from "../timezones";

describe("Phase 1 data layer", () => {
	it("resolves each v1-era IANA id to its own geographic record", () => {
		// Previously grouped by @vvo/tzdb under Africa/Abidjan (UTC+0). Emitting
		// per-id records keeps Reykjavik resolving to Iceland — not Abidjan.
		const rk = getTimezoneRecord("Atlantic/Reykjavik");
		expect(rk?.country).toBe("Iceland");
		expect(rk?.countryCode).toBe("IS");
		expect(rk?.lat).toBeCloseTo(64.15, 0);

		const dhaka = getTimezoneRecord("Asia/Dhaka");
		expect(dhaka?.country).toBe("Bangladesh");
		expect(dhaka?.lat).toBeGreaterThan(23);

		// Legacy aliases resolve to the canonical zone's city.
		const usPacific = getTimezoneRecord("US/Pacific");
		expect(usPacific?.canonicalId).toBe("America/Los_Angeles");
		expect(usPacific?.city).toBe("Los Angeles");
	});

	it("ships lat/lon and countryCode for every record", () => {
		for (const r of TIMEZONE_RECORDS) {
			expect(typeof r.lat).toBe("number");
			expect(typeof r.lon).toBe("number");
			expect(r.lat).toBeGreaterThanOrEqual(-90);
			expect(r.lat).toBeLessThanOrEqual(90);
			expect(r.lon).toBeGreaterThanOrEqual(-180);
			expect(r.lon).toBeLessThanOrEqual(180);
			expect(typeof r.countryCode).toBe("string");
		}
	});

	it("compat shim exposes searchable entries for the pre-flight test cases", () => {
		const tests = ["dhaka", "reykjavik", "ushuaia", "male", "apia"];
		for (const q of tests) {
			const hits = searchTimezones(q);
			expect(hits.length, `no hit for "${q}"`).toBeGreaterThan(0);
		}
	});

	it("compat shim TIMEZONE_DATA still exposes the v1 TimezoneData shape", () => {
		const ny = TIMEZONE_DATA.find((t) => t.id === "America/New_York");
		expect(ny).toBeDefined();
		expect(ny!.displayName).toContain("New York");
		expect(ny!.searchTerms.length).toBeGreaterThan(0);
	});
});
