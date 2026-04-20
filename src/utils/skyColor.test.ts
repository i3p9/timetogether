import { describe, expect, it } from "vitest";
import { getSkyColors } from "./skyColor";

const hexRgb = /^#[0-9a-f]{6}$/;

function toLightness(hex: string): number {
	// Quick luminance check from sRGB hex — sufficient for "darker than / brighter than" tests.
	const r = parseInt(hex.slice(1, 3), 16) / 255;
	const g = parseInt(hex.slice(3, 5), 16) / 255;
	const b = parseInt(hex.slice(5, 7), 16) / 255;
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe("getSkyColors", () => {
	it("produces valid sRGB hex strings for all three stops", () => {
		const sky = getSkyColors(new Date("2026-04-15T12:00:00Z"), "UTC");
		expect(sky.top).toMatch(hexRgb);
		expect(sky.mid).toMatch(hexRgb);
		expect(sky.bottom).toMatch(hexRgb);
	});

	it("sunset mid-stop is warmer than the top — the anchor that proves 3-stop gradient works", () => {
		// 18:00 UTC anchor has top=violet, mid=magenta, bottom=orange. At that
		// hour, mid's red channel should be comfortably higher than top's.
		const sunset = getSkyColors(new Date("2026-04-15T18:00:00Z"), "UTC");
		const topR = parseInt(sunset.top.slice(1, 3), 16);
		const midR = parseInt(sunset.mid.slice(1, 3), 16);
		expect(midR).toBeGreaterThan(topR);
	});

	it("midnight is darker than noon", () => {
		const midnight = getSkyColors(new Date("2026-04-15T00:00:00Z"), "UTC");
		const noon = getSkyColors(new Date("2026-04-15T12:00:00Z"), "UTC");
		expect(toLightness(midnight.top)).toBeLessThan(toLightness(noon.top));
		expect(midnight.isDark).toBe(true);
		expect(noon.isDark).toBe(false);
	});

	it("honors the target timezone — Tokyo at UTC midnight is mid-morning", () => {
		const utcMidnight = new Date("2026-04-15T00:00:00Z");
		const tokyo = getSkyColors(utcMidnight, "Asia/Tokyo"); // 09:00 local
		expect(tokyo.hour).toBe(9);
		expect(tokyo.isDark).toBe(false);
	});

	it("interpolates within an hour — minute precision shifts the color", () => {
		const h7 = getSkyColors(new Date("2026-04-15T07:00:00Z"), "UTC");
		const h7_30 = getSkyColors(new Date("2026-04-15T07:30:00Z"), "UTC");
		expect(h7.top).not.toBe(h7_30.top);
		expect(h7_30.fractionalHour).toBeCloseTo(7.5, 5);
	});

	it("wraps cleanly at the 23→0 boundary", () => {
		const lateNight = getSkyColors(new Date("2026-04-15T23:59:00Z"), "UTC");
		const earlyMorning = getSkyColors(new Date("2026-04-16T00:01:00Z"), "UTC");
		expect(lateNight.isDark).toBe(true);
		expect(earlyMorning.isDark).toBe(true);
		// Within 2 minutes, colors should be visually very close.
		expect(toLightness(lateNight.top)).toBeCloseTo(
			toLightness(earlyMorning.top),
			1
		);
	});
});
