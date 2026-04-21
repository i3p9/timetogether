/**
 * The subsolar point — the (lat, lon) on Earth where the sun is directly
 * overhead right now. Used to orient the globe so cobe's camera-facing
 * lighting lines up with the hemisphere that's actually in daylight.
 *
 * Accuracy: within ~0.5° of an ephemeris. Good enough for a real-time globe.
 */

export interface Subsolar {
	/** Solar declination, degrees. */
	lat: number;
	/** Sub-solar longitude, degrees (−180…180). */
	lon: number;
}

export function getSubsolarPoint(date: Date = new Date()): Subsolar {
	const start = Date.UTC(date.getUTCFullYear(), 0, 0);
	const diff = date.getTime() - start;
	const dayOfYear = Math.floor(diff / 86_400_000);

	const decl =
		-23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));

	// Equation of time (minutes) — corrects for Earth's elliptical orbit.
	const b = ((2 * Math.PI) / 365) * (dayOfYear - 81);
	const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);

	const utcHours =
		date.getUTCHours() +
		date.getUTCMinutes() / 60 +
		date.getUTCSeconds() / 3600;

	let lon = -15 * (utcHours - 12 + eot / 60);
	// Normalize to (−180, 180].
	lon = ((lon + 540) % 360) - 180;

	return { lat: decl, lon };
}
