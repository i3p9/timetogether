import { describe, expect, it } from "vitest";
import { getSubsolarPoint } from "./subsolar";

describe("getSubsolarPoint", () => {
	it("puts subsolar near (0, 0) at noon UTC on an equinox", () => {
		// March equinox ~2026-03-20 ~15:00 UTC; use noon UTC to test the math only.
		const equinoxNoon = new Date("2026-03-20T12:00:00Z");
		const { lat, lon } = getSubsolarPoint(equinoxNoon);
		expect(Math.abs(lat)).toBeLessThan(2);
		expect(Math.abs(lon)).toBeLessThan(5);
	});

	it("moves westward ~15° per hour", () => {
		const t0 = new Date("2026-06-15T12:00:00Z");
		const t1 = new Date("2026-06-15T13:00:00Z");
		const { lon: lon0 } = getSubsolarPoint(t0);
		const { lon: lon1 } = getSubsolarPoint(t1);
		expect(lon0 - lon1).toBeGreaterThan(14);
		expect(lon0 - lon1).toBeLessThan(16);
	});

	it("puts declination ≈ +23° on the June solstice", () => {
		const juneSolstice = new Date("2026-06-21T12:00:00Z");
		const { lat } = getSubsolarPoint(juneSolstice);
		expect(lat).toBeGreaterThan(22);
		expect(lat).toBeLessThan(24);
	});

	it("returns longitude in (−180, 180]", () => {
		for (let h = 0; h < 24; h++) {
			const d = new Date(Date.UTC(2026, 5, 1, h, 0, 0));
			const { lon } = getSubsolarPoint(d);
			expect(lon).toBeGreaterThan(-180);
			expect(lon).toBeLessThanOrEqual(180);
		}
	});
});
