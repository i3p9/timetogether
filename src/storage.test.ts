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
		storage.saveSettings({ is24HourFormat: true });
		expect(storage.loadSettings()).toEqual({ is24HourFormat: true });
	});

	it("returns default settings when none stored", () => {
		expect(storage.loadSettings()).toEqual({ is24HourFormat: false });
	});
});
