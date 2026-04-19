import { describe, expect, it } from "vitest";
import { formatOffset, getOffsetMinutes } from "./offset";

describe("formatOffset", () => {
	it("formats whole-hour positive offsets without minutes", () => {
		expect(formatOffset(60)).toBe("+1");
		expect(formatOffset(540)).toBe("+9");
	});

	it("formats whole-hour negative offsets", () => {
		expect(formatOffset(-300)).toBe("-5");
	});

	it("preserves half-hour offsets (IST +5:30)", () => {
		expect(formatOffset(330)).toBe("+5:30");
	});

	it("preserves quarter-hour offsets (NPT +5:45)", () => {
		expect(formatOffset(345)).toBe("+5:45");
	});

	it("preserves negative half-hour offsets (NST -3:30)", () => {
		expect(formatOffset(-210)).toBe("-3:30");
	});

	it("returns +0 for zero", () => {
		expect(formatOffset(0)).toBe("+0");
	});
});

describe("getOffsetMinutes", () => {
	// Jan is winter (standard time) for northern hemisphere zones.
	const jan = new Date("2026-01-15T12:00:00Z");

	it("returns 0 for UTC", () => {
		expect(getOffsetMinutes("UTC", jan)).toBe(0);
	});

	it("returns +330 for Asia/Kolkata (IST)", () => {
		expect(getOffsetMinutes("Asia/Kolkata", jan)).toBe(330);
	});

	it("returns +345 for Asia/Kathmandu (NPT)", () => {
		expect(getOffsetMinutes("Asia/Kathmandu", jan)).toBe(345);
	});

	it("returns -300 for America/New_York in January (EST)", () => {
		expect(getOffsetMinutes("America/New_York", jan)).toBe(-300);
	});
});
