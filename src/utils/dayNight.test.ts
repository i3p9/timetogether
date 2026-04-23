import { describe, expect, it } from "vitest";
import { getDayOrNight } from "./dayNight";

describe("getDayOrNight", () => {
	it("returns 'day' at noon UTC", () => {
		const noon = new Date("2026-01-15T12:00:00Z");
		expect(getDayOrNight(noon, "UTC")).toBe("day");
	});

	it("returns 'night' at midnight UTC", () => {
		const midnight = new Date("2026-01-15T00:00:00Z");
		expect(getDayOrNight(midnight, "UTC")).toBe("night");
	});

	it("treats 6:00 as day (lower boundary)", () => {
		const sixAm = new Date("2026-01-15T06:00:00Z");
		expect(getDayOrNight(sixAm, "UTC")).toBe("day");
	});

	it("treats 18:00 as night (upper boundary)", () => {
		const sixPm = new Date("2026-01-15T18:00:00Z");
		expect(getDayOrNight(sixPm, "UTC")).toBe("night");
	});

	it("honors timezone — Tokyo is day while UTC is night", () => {
		// 22:00 UTC = 07:00 next-day Tokyo
		const utcNight = new Date("2026-01-15T22:00:00Z");
		expect(getDayOrNight(utcNight, "UTC")).toBe("night");
		expect(getDayOrNight(utcNight, "Asia/Tokyo")).toBe("day");
	});
});
