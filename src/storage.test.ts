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
				order: 0,
			},
		];
		storage.saveFriends(friends);
		const loaded = storage.loadFriends();
		expect(loaded).toHaveLength(1);
		expect(loaded[0].name).toBe("Akira");
		expect(loaded[0].addedAt).toBeInstanceOf(Date);
		expect(loaded[0].addedAt.toISOString()).toBe("2026-01-15T10:00:00.000Z");
		expect(loaded[0].order).toBe(0);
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
		expect(loaded[0].customLocation).toBeUndefined();
		expect(loaded[0].order).toBe(0);
		expect(localStorage.getItem("time-together-friends")).toContain(
			'"order":0'
		);
	});

	it("back-fills missing `order` alphabetically for legacy payloads", () => {
		// Pre-step-3 payload has no `order` field. Migration should assign
		// sequential order matching the v1 alphabetical sort, so the first
		// post-upgrade render is identical to v1.
		localStorage.setItem(
			"time-together-friends",
			JSON.stringify([
				{
					id: "c",
					name: "Charlie",
					timezone: "Asia/Tokyo",
					timezoneDisplay: "Tokyo",
					addedAt: new Date().toISOString(),
				},
				{
					id: "a",
					name: "Alice",
					timezone: "Europe/London",
					timezoneDisplay: "London",
					addedAt: new Date().toISOString(),
				},
				{
					id: "b",
					name: "Bob",
					timezone: "America/New_York",
					timezoneDisplay: "New York",
					addedAt: new Date().toISOString(),
				},
			])
		);
		const loaded = storage.loadFriends();
		const byId = Object.fromEntries(loaded.map((f) => [f.id, f.order]));
		expect(byId).toEqual({ a: 0, b: 1, c: 2 });
	});

	it("preserves explicit `order` on round-trip (no clobber)", () => {
		const friends: Friend[] = [
			{
				id: "1",
				name: "Bob",
				timezone: "Europe/London",
				timezoneDisplay: "London",
				addedAt: new Date(),
				order: 5,
			},
			{
				id: "2",
				name: "Alice",
				timezone: "Asia/Tokyo",
				timezoneDisplay: "Tokyo",
				addedAt: new Date(),
				order: 2,
			},
		];
		storage.saveFriends(friends);
		const loaded = storage.loadFriends();
		expect(loaded.find((f) => f.id === "1")!.order).toBe(5);
		expect(loaded.find((f) => f.id === "2")!.order).toBe(2);
	});

	it("round-trips settings", () => {
		storage.saveSettings({
			is24HourFormat: true,
			skyGradient: false,
			showDayStrip: false,
			globeFrameRate: 60,
		});
		expect(storage.loadSettings()).toEqual({
			is24HourFormat: true,
			skyGradient: false,
			showDayStrip: false,
			globeFrameRate: 60,
		});
	});

	it("returns default settings when none stored", () => {
		expect(storage.loadSettings()).toEqual({
			is24HourFormat: false,
			skyGradient: true,
			showDayStrip: false,
			globeFrameRate: 30,
		});
	});

	it("back-fills new setting keys onto legacy saved payloads", () => {
		// Pre-v2.x payloads missing newer keys — should load with the new defaults.
		localStorage.setItem(
			"time-together-settings",
			JSON.stringify({ is24HourFormat: true })
		);
		expect(storage.loadSettings()).toEqual({
			is24HourFormat: true,
			skyGradient: true,
			showDayStrip: false,
			globeFrameRate: 30,
		});
	});

	it("ignores invalid saved setting types and rewrites a clean payload", () => {
		localStorage.setItem(
			"time-together-settings",
			JSON.stringify({
				is24HourFormat: "yes",
				skyGradient: null,
				showDayStrip: true,
				globeFrameRate: 144,
			})
		);

		expect(storage.loadSettings()).toEqual({
			is24HourFormat: false,
			skyGradient: true,
			showDayStrip: true,
			globeFrameRate: 30,
		});
		expect(localStorage.getItem("time-together-settings")).toBe(
			JSON.stringify({
				is24HourFormat: false,
				skyGradient: true,
				showDayStrip: true,
				globeFrameRate: 30,
			})
		);
	});

	it("settings: keeps explicit globe frame rate choices", () => {
		localStorage.setItem(
			"time-together-settings",
			JSON.stringify({
				is24HourFormat: false,
				skyGradient: true,
				showDayStrip: false,
				globeFrameRate: "max",
			})
		);

		expect(storage.loadSettings().globeFrameRate).toBe("max");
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

	it("recents: normalizes malformed saved payloads", () => {
		localStorage.setItem(
			"time-together-recent-timezones",
			JSON.stringify([
				"Asia/Tokyo",
				42,
				"Asia/Tokyo",
				"Europe/London",
				null,
				"America/New_York",
				"Asia/Dhaka",
				"Europe/Paris",
				"Australia/Sydney",
			])
		);

		expect(storage.loadRecentTimezones()).toEqual([
			"Asia/Tokyo",
			"Europe/London",
			"America/New_York",
			"Asia/Dhaka",
			"Europe/Paris",
		]);
		expect(localStorage.getItem("time-together-recent-timezones")).toBe(
			JSON.stringify([
				"Asia/Tokyo",
				"Europe/London",
				"America/New_York",
				"Asia/Dhaka",
				"Europe/Paris",
			])
		);
	});
});
