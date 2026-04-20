import { beforeEach, describe, expect, it } from "vitest";
import { storage } from "./storage";
import type { Friend } from "./types";

describe("storage round-trip", () => {
	beforeEach(() => {
		storage.clearAll();
	});

	it("saves and loads friends with Date rehydration", () => {
		const friends: Friend[] = [
			{
				id: "1",
				name: "Akira",
				timezone: "Asia/Tokyo",
				timezoneDisplay: "Tokyo, Japan",
				addedAt: new Date("2026-01-15T10:00:00Z"),
			},
		];
		storage.saveFriends(friends);
		const loaded = storage.loadFriends();
		expect(loaded).toHaveLength(1);
		expect(loaded[0].name).toBe("Akira");
		expect(loaded[0].addedAt).toBeInstanceOf(Date);
		expect(loaded[0].addedAt.toISOString()).toBe("2026-01-15T10:00:00.000Z");
	});

	it("back-fills missing timezoneDisplay from timezone id", () => {
		// Simulate a pre-migration entry saved without timezoneDisplay.
		localStorage.setItem(
			"time-together-friends",
			JSON.stringify([
				{
					id: "1",
					name: "Legacy",
					timezone: "America/New_York",
					addedAt: new Date().toISOString(),
				},
			])
		);
		const loaded = storage.loadFriends();
		expect(loaded[0].timezoneDisplay).toBe("America/New York");
	});

	it("round-trips settings", () => {
		storage.saveSettings({ is24HourFormat: true, skyGradient: false });
		expect(storage.loadSettings()).toEqual({
			is24HourFormat: true,
			skyGradient: false,
		});
	});

	it("returns default settings when none stored", () => {
		expect(storage.loadSettings()).toEqual({
			is24HourFormat: false,
			skyGradient: true,
		});
	});

	it("back-fills new setting keys onto legacy saved payloads", () => {
		// Pre-v2.3 payload missing skyGradient — should still load with the new default.
		localStorage.setItem(
			"time-together-settings",
			JSON.stringify({ is24HourFormat: true })
		);
		expect(storage.loadSettings()).toEqual({
			is24HourFormat: true,
			skyGradient: true,
		});
	});

	it("recents: MRU order, dedupes, capped at 5", () => {
		storage.pushRecentTimezone("Asia/Tokyo");
		storage.pushRecentTimezone("Europe/London");
		storage.pushRecentTimezone("Asia/Tokyo"); // re-pick
		storage.pushRecentTimezone("America/New_York");
		storage.pushRecentTimezone("Asia/Dhaka");
		storage.pushRecentTimezone("Europe/Paris");
		storage.pushRecentTimezone("Australia/Sydney"); // 6th push, drops last

		const recents = storage.loadRecentTimezones();
		expect(recents).toEqual([
			"Australia/Sydney",
			"Europe/Paris",
			"Asia/Dhaka",
			"America/New_York",
			"Asia/Tokyo",
		]);
	});

	it("recents: returns [] when none stored", () => {
		expect(storage.loadRecentTimezones()).toEqual([]);
	});
});
