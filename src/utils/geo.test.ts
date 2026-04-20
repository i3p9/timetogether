import { describe, expect, it } from "vitest";
import { haversineKm, findNearestTimezone } from "./geo";

describe("haversineKm", () => {
	it("is zero for identical points", () => {
		expect(haversineKm(0, 0, 0, 0)).toBeCloseTo(0);
	});

	it("matches known distances (London → Paris ≈ 344 km)", () => {
		const d = haversineKm(51.5074, -0.1278, 48.8566, 2.3522);
		expect(d).toBeGreaterThan(330);
		expect(d).toBeLessThan(360);
	});

	it("is symmetric", () => {
		const d1 = haversineKm(40, -74, 35, 139);
		const d2 = haversineKm(35, 139, 40, -74);
		expect(d1).toBeCloseTo(d2);
	});
});

describe("findNearestTimezone", () => {
	it("maps Dhaka coords (23.7, 90.4) → Asia/Dhaka", async () => {
		const r = await findNearestTimezone(23.7231, 90.4086);
		expect(r?.id).toBe("Asia/Dhaka");
	});

	it("maps NYC coords (40.7, -74) → America/New_York", async () => {
		const r = await findNearestTimezone(40.7128, -74.006);
		expect(r?.id).toBe("America/New_York");
	});

	it("maps Tokyo coords (35.7, 139.7) → Asia/Tokyo", async () => {
		const r = await findNearestTimezone(35.6762, 139.6503);
		expect(r?.id).toBe("Asia/Tokyo");
	});

	it("maps Reykjavik coords (64.1, -21.9) → Atlantic/Reykjavik (not Africa/Abidjan)", async () => {
		const r = await findNearestTimezone(64.1466, -21.9426);
		expect(r?.id).toBe("Atlantic/Reykjavik");
	});
});
