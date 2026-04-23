import { beforeEach, describe, expect, it } from "vitest";
import { storage } from "../storage";
import { getTimezoneRecord } from "./timezones";

describe("v1 → Phase 1 migration", () => {
	beforeEach(() => {
		storage.clearAll();
	});

	it("a v1-persisted friend still loads and resolves to a new-layer record", () => {
		// Simulate the exact JSON v1 would have written to localStorage.
		const v1Payload = [
			{
				id: "1734567890123",
				name: "Akira",
				timezone: "Asia/Tokyo",
				timezoneDisplay: "Tokyo, Japan",
				customLocation: "",
				addedAt: "2026-01-15T10:00:00.000Z",
			},
			{
				id: "1734567890124",
				name: "Gunnar",
				// This is the critical case: prior to Phase 1, @vvo/tzdb would
				// have collapsed this id into Africa/Abidjan. Per-id records
				// keep it resolving to Reykjavik, Iceland.
				timezone: "Atlantic/Reykjavik",
				timezoneDisplay: "Reykjavik, Iceland",
				addedAt: "2026-01-15T10:00:00.000Z",
			},
		];
		localStorage.setItem("time-together-friends", JSON.stringify(v1Payload));

		const loaded = storage.loadFriends();
		expect(loaded).toHaveLength(2);
		expect(loaded[0].order).toBe(0);
		expect(loaded[1].order).toBe(1);
		expect(loaded[0].customLocation).toBeUndefined();

		const akira = getTimezoneRecord(loaded[0].timezone);
		expect(akira?.country).toBe("Japan");
		expect(akira?.city).toBe("Tokyo");

		const gunnar = getTimezoneRecord(loaded[1].timezone);
		expect(gunnar?.country).toBe("Iceland");
		expect(gunnar?.city).toMatch(/Reykjav/);
		expect(localStorage.getItem("time-together-friends")).toContain(
			'"order":0'
		);
	});

	it("preserves friends saved with the v1 shorthand (no timezoneDisplay)", () => {
		localStorage.setItem(
			"time-together-friends",
			JSON.stringify([
				{
					id: "42",
					name: "Legacy",
					timezone: "America/Los_Angeles",
					addedAt: "2026-01-15T10:00:00.000Z",
				},
			])
		);
		const loaded = storage.loadFriends();
		expect(loaded[0].timezoneDisplay).toBe("America/Los Angeles");
		// Looking up by stored id still returns a usable record.
		expect(getTimezoneRecord(loaded[0].timezone)?.country).toBe(
			"United States of America"
		);
	});
});
