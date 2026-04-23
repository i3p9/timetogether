/**
 * Dark-first sky palette anchored to hour-of-day and interpolated in OKLCH.
 *
 * Three-stop anchors (top / mid / bottom) let the horizon carry a different
 * hue from the zenith — the thing that makes real skies at dawn and sunset
 * read as atmospheric rather than as a straight color lerp.
 *
 * OKLCH is perceptually uniform, so a linear lerp between two anchor colors
 * stays on a hue-true path instead of dipping through muddy mid-tones the way
 * sRGB lerps do. Hue takes the short arc so e.g. 350° → 30° sweeps through 0°.
 */

type Oklch = readonly [number, number, number]; // L (0–1), C (0–~0.4), H (0–360°)

interface SkyAnchor {
	hour: number; // 0–24, inclusive of 24 to wrap
	top: Oklch;
	mid: Oklch;
	bottom: Oklch;
}

const ANCHORS: readonly SkyAnchor[] = [
	// deep night — uniform indigo, horizon barely lighter
	{
		hour: 0,
		top: [0.16, 0.07, 265],
		mid: [0.13, 0.06, 268],
		bottom: [0.1, 0.05, 270],
	},
	// pre-dawn — purple zenith, a pinprick of magenta at the horizon
	{
		hour: 4,
		top: [0.22, 0.09, 280],
		mid: [0.24, 0.11, 320],
		bottom: [0.3, 0.13, 355],
	},
	// dawn — classic layered sunrise: rose top, magenta mid, orange horizon
	{
		hour: 6,
		top: [0.5, 0.13, 290],
		mid: [0.58, 0.18, 10],
		bottom: [0.6, 0.2, 40],
	},
	// morning — blue zenith paling toward a near-white horizon
	{
		hour: 8,
		top: [0.7, 0.12, 230],
		mid: [0.82, 0.08, 225],
		bottom: [0.92, 0.04, 225],
	},
	// midday — rich azure at top, hazy pale blue at horizon
	{
		hour: 12,
		top: [0.62, 0.16, 240],
		mid: [0.78, 0.11, 230],
		bottom: [0.9, 0.06, 225],
	},
	// late afternoon — blue zenith, gold mid, warm horizon (pre-sunset glow)
	{
		hour: 16,
		top: [0.65, 0.13, 235],
		mid: [0.78, 0.12, 75],
		bottom: [0.82, 0.15, 55],
	},
	// sunset — violet top, magenta mid, orange horizon. The money shot.
	{
		hour: 18,
		top: [0.38, 0.14, 290],
		mid: [0.55, 0.2, 355],
		bottom: [0.65, 0.2, 40],
	},
	// dusk — receding magenta, last warmth at horizon
	{
		hour: 20,
		top: [0.28, 0.13, 295],
		mid: [0.32, 0.15, 345],
		bottom: [0.32, 0.15, 25],
	},
	// night — deep indigo
	{
		hour: 22,
		top: [0.2, 0.09, 270],
		mid: [0.15, 0.07, 270],
		bottom: [0.11, 0.06, 270],
	},
	// wrap to 00:00
	{
		hour: 24,
		top: [0.16, 0.07, 265],
		mid: [0.13, 0.06, 268],
		bottom: [0.1, 0.05, 270],
	},
] as const;

export interface SkyColors {
	top: string; // #rrggbb (zenith)
	mid: string; // horizon haze / warmth band
	bottom: string; // horizon
	hour: number; // 0–23, integer, in the target timezone
	fractionalHour: number; // 0–24, with minute precision
	/** True when the sky is dim enough that card text should flip to light. */
	isDark: boolean;
}

export function getSkyColors(date: Date, timezone: string): SkyColors {
	const { hour, fractionalHour } = hourInTimezone(date, timezone);

	const [lo, hi] = bracket(fractionalHour);
	const span = hi.hour - lo.hour || 1;
	const t = (fractionalHour - lo.hour) / span;

	const top = lerpOklch(lo.top, hi.top, t);
	const mid = lerpOklch(lo.mid, hi.mid, t);
	const bottom = lerpOklch(lo.bottom, hi.bottom, t);

	return {
		top: oklchToHex(top),
		mid: oklchToHex(mid),
		bottom: oklchToHex(bottom),
		hour,
		fractionalHour,
		isDark: top[0] < 0.5,
	};
}

/**
 * Sky horizon color at each integer hour 0–24, precomputed once. The day-strip
 * renders this as a 24-step gradient; the palette is location-independent, so
 * every card's strip uses the same array.
 */
export const SKY_HORIZON_BY_HOUR: readonly string[] = Array.from(
	{ length: 25 },
	(_, h) => {
		const [lo, hi] = bracket(h);
		const span = hi.hour - lo.hour || 1;
		const t = (h - lo.hour) / span;
		return oklchToHex(lerpOklch(lo.bottom, hi.bottom, t));
	}
);

function hourInTimezone(
	date: Date,
	timezone: string
): { hour: number; fractionalHour: number } {
	const parts = new Intl.DateTimeFormat("en-GB", {
		timeZone: timezone,
		hour: "2-digit",
		minute: "2-digit",
		hour12: false,
	}).formatToParts(date);
	const hourPart = parts.find((p) => p.type === "hour")?.value ?? "0";
	const minutePart = parts.find((p) => p.type === "minute")?.value ?? "0";
	// Intl occasionally emits "24" at midnight in en-GB; normalize.
	const hour = Number(hourPart) % 24;
	const minute = Number(minutePart);
	return { hour, fractionalHour: hour + minute / 60 };
}

function bracket(t: number): [SkyAnchor, SkyAnchor] {
	for (let i = 0; i < ANCHORS.length - 1; i++) {
		if (ANCHORS[i].hour <= t && t <= ANCHORS[i + 1].hour) {
			return [ANCHORS[i], ANCHORS[i + 1]];
		}
	}
	return [ANCHORS[0], ANCHORS[1]];
}

function lerpOklch(a: Oklch, b: Oklch, t: number): Oklch {
	const L = a[0] + (b[0] - a[0]) * t;
	const C = a[1] + (b[1] - a[1]) * t;
	// Shortest-arc hue lerp so peach (30°) → indigo (270°) doesn't dip through green.
	const dh = (((b[2] - a[2]) % 360) + 540) % 360;
	const H = (a[2] + (dh - 180) * t + 360) % 360;
	return [L, C, H];
}

/**
 * OKLCH → linear sRGB → gamma-encoded sRGB → hex.
 * Matrix constants from Björn Ottosson's OKLab spec.
 */
function oklchToHex([L, C, h]: Oklch): string {
	const hRad = (h * Math.PI) / 180;
	const a = C * Math.cos(hRad);
	const b = C * Math.sin(hRad);

	const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
	const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
	const s_ = L - 0.0894841775 * a - 1.291485548 * b;

	const lCube = l_ ** 3;
	const mCube = m_ ** 3;
	const sCube = s_ ** 3;

	const r = 4.0767416621 * lCube - 3.3077115913 * mCube + 0.2309699292 * sCube;
	const g = -1.2684380046 * lCube + 2.6097574011 * mCube - 0.3413193965 * sCube;
	const bLin =
		-0.0041960863 * lCube - 0.7034186147 * mCube + 1.707614701 * sCube;

	return "#" + [r, g, bLin].map(linearToSrgbHex).join("");
}

function linearToSrgbHex(c: number): string {
	const clipped = Math.max(0, Math.min(1, c));
	const encoded =
		clipped >= 0.0031308
			? 1.055 * Math.pow(clipped, 1 / 2.4) - 0.055
			: 12.92 * clipped;
	return Math.round(Math.max(0, Math.min(1, encoded)) * 255)
		.toString(16)
		.padStart(2, "0");
}
