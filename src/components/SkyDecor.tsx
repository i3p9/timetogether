interface SkyDecorProps {
	fractionalHour: number; // 0–24 in the friend's local time
}

/**
 * Decorative weather / celestial layer rendered above the sky gradient and
 * below the card text. Inline SVG — no external assets, bundled with the app.
 *
 * Scene selection by hour bucket:
 *  - 05–08  dawn      → fading sparkle stars + warm cloud wisps at horizon
 *  - 08–17  day       → soft white clouds with atmospheric depth
 *  - 17–19  sunset    → warm-lit clouds
 *  - 19–22  dusk      → moon + first stars + distant purple cloud
 *  - 22–05  night     → moon with halo + scattered sparkle stars
 *
 * Two Gaussian-blur filters do the heavy lifting. `cloud-near` puts a
 * half-pixel softness on foreground clouds so their edges read as
 * photographic instead of stacked-ellipse. `cloud-far` blurs distant clouds
 * harder for atmospheric perspective (haze over distance).
 */
export function SkyDecor({ fractionalHour }: SkyDecorProps) {
	const scene = pickScene(fractionalHour);

	return (
		<svg
			viewBox='0 0 320 110'
			preserveAspectRatio='xMidYMid slice'
			className='pointer-events-none absolute inset-0 h-full w-full'
			aria-hidden='true'
		>
			<defs>
				<filter
					id='cloud-near'
					x='-20%'
					y='-20%'
					width='140%'
					height='140%'
					colorInterpolationFilters='sRGB'
				>
					<feGaussianBlur stdDeviation='0.45' />
				</filter>
				<filter
					id='cloud-far'
					x='-25%'
					y='-25%'
					width='150%'
					height='150%'
					colorInterpolationFilters='sRGB'
				>
					<feGaussianBlur stdDeviation='1.2' />
				</filter>
				<radialGradient id='moon-halo' cx='0.5' cy='0.5' r='0.5'>
					<stop offset='0%' stopColor='#fff4d6' stopOpacity='0.55' />
					<stop offset='45%' stopColor='#fff4d6' stopOpacity='0.18' />
					<stop offset='100%' stopColor='#fff4d6' stopOpacity='0' />
				</radialGradient>
				<CloudGradients />
			</defs>
			{scene === "dawn" && <DawnScene />}
			{scene === "day" && <DayClouds />}
			{scene === "sunset" && <SunsetClouds />}
			{scene === "dusk" && <DuskScene />}
			{scene === "night" && <NightScene />}
		</svg>
	);
}

type Scene = "dawn" | "day" | "sunset" | "dusk" | "night";

function pickScene(h: number): Scene {
	if (h >= 5 && h < 8) return "dawn";
	if (h >= 8 && h < 17) return "day";
	if (h >= 17 && h < 19) return "sunset";
	if (h >= 19 && h < 22) return "dusk";
	return "night";
}

function CloudGradients() {
	// Vertical gradient on every cloud so the top catches "sunlight" and the
	// belly reads slightly cooler/darker. That single trick is what separates a
	// puffy cloud from a flat blob.
	return (
		<>
			<linearGradient id='cloud-day' x1='0' y1='0' x2='0' y2='1'>
				<stop offset='0%' stopColor='#ffffff' stopOpacity='1' />
				<stop offset='55%' stopColor='#f3f7ff' stopOpacity='0.95' />
				<stop offset='100%' stopColor='#c4d2e6' stopOpacity='0.88' />
			</linearGradient>
			<linearGradient id='cloud-sunset' x1='0' y1='0' x2='0' y2='1'>
				<stop offset='0%' stopColor='#fff2d0' stopOpacity='0.98' />
				<stop offset='55%' stopColor='#ffba7a' stopOpacity='0.92' />
				<stop offset='100%' stopColor='#c0543a' stopOpacity='0.82' />
			</linearGradient>
			<linearGradient id='cloud-dawn' x1='0' y1='0' x2='0' y2='1'>
				<stop offset='0%' stopColor='#ffd6b0' stopOpacity='0.9' />
				<stop offset='100%' stopColor='#a35f4a' stopOpacity='0.72' />
			</linearGradient>
			<linearGradient id='cloud-dusk' x1='0' y1='0' x2='0' y2='1'>
				<stop offset='0%' stopColor='#7e6290' stopOpacity='0.8' />
				<stop offset='100%' stopColor='#231735' stopOpacity='0.68' />
			</linearGradient>
		</>
	);
}

interface CloudProps {
	x: number;
	y: number;
	scale?: number;
	fill: string;
	opacity?: number;
	highlight?: boolean;
	shadow?: boolean;
	distant?: boolean;
}

/**
 * Puffy cloud built from five overlapping lobes with a gradient fill for
 * depth. `distant` flag switches the blur filter from `cloud-near` (crisp, a
 * hair of softness) to `cloud-far` (hazy, low-contrast) for atmospheric
 * perspective.
 */
function Cloud({
	x,
	y,
	scale = 1,
	fill,
	opacity = 0.92,
	highlight = true,
	shadow = true,
	distant = false,
}: CloudProps) {
	const filter = distant ? "url(#cloud-far)" : "url(#cloud-near)";
	return (
		<g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
			{shadow && (
				<ellipse
					cx='2'
					cy='13'
					rx='28'
					ry='2.4'
					fill='rgba(0,0,0,0.22)'
					opacity='0.55'
					filter='url(#cloud-near)'
				/>
			)}
			<g filter={filter}>
				{/* Body: 5 overlapping lobes, ordered back-to-front so the gradient
				    reads continuously across the silhouette. */}
				<ellipse cx='-17' cy='6' rx='12' ry='7' fill={fill} />
				<ellipse cx='18' cy='4' rx='11' ry='7' fill={fill} />
				<ellipse cx='-5' cy='-1' rx='14' ry='10' fill={fill} />
				<ellipse cx='9' cy='-2' rx='12' ry='9' fill={fill} />
				<ellipse cx='2' cy='8' rx='26' ry='5' fill={fill} />
			</g>
			{highlight && (
				<g filter='url(#cloud-near)'>
					<ellipse
						cx='-4'
						cy='-5'
						rx='6'
						ry='1.6'
						fill='rgba(255,255,255,0.55)'
					/>
					<ellipse
						cx='7'
						cy='-6'
						rx='3.5'
						ry='1'
						fill='rgba(255,255,255,0.4)'
					/>
				</g>
			)}
		</g>
	);
}

function DayClouds() {
	return (
		<g>
			<Cloud x={240} y={24} scale={1.15} fill='url(#cloud-day)' opacity={0.9} />
			<Cloud
				x={55}
				y={48}
				scale={0.7}
				fill='url(#cloud-day)'
				opacity={0.6}
				highlight={false}
				shadow={false}
				distant
			/>
			<Cloud
				x={160}
				y={86}
				scale={0.5}
				fill='url(#cloud-day)'
				opacity={0.38}
				highlight={false}
				shadow={false}
				distant
			/>
		</g>
	);
}

function SunsetClouds() {
	return (
		<g>
			<Cloud
				x={235}
				y={22}
				scale={1.25}
				fill='url(#cloud-sunset)'
				opacity={0.9}
			/>
			<Cloud
				x={100}
				y={52}
				scale={0.85}
				fill='url(#cloud-sunset)'
				opacity={0.7}
				highlight={false}
				distant
			/>
			<Cloud
				x={35}
				y={28}
				scale={0.55}
				fill='url(#cloud-sunset)'
				opacity={0.5}
				highlight={false}
				shadow={false}
				distant
			/>
		</g>
	);
}

function DawnScene() {
	return (
		<g>
			<Sparkle cx={40} cy={18} size={1.2} opacity={0.55} />
			<Star cx={100} cy={10} r={0.6} opacity={0.4} />
			<Sparkle cx={260} cy={14} size={1} opacity={0.4} />
			<Cloud
				x={235}
				y={58}
				scale={0.95}
				fill='url(#cloud-dawn)'
				opacity={0.75}
				highlight={false}
			/>
			<Cloud
				x={70}
				y={74}
				scale={0.65}
				fill='url(#cloud-dawn)'
				opacity={0.6}
				highlight={false}
				shadow={false}
				distant
			/>
		</g>
	);
}

/** Plain star — small point of light. Cheap, used for background scatter. */
function Star({
	cx,
	cy,
	r,
	opacity = 1,
}: {
	cx: number;
	cy: number;
	r: number;
	opacity?: number;
}) {
	return <circle cx={cx} cy={cy} r={r} fill='#ffffff' opacity={opacity} />;
}

/** 4-point sparkle — two thin crossed ellipses + a bright core. Reads as
 * "twinkle" rather than "pixel". Reserve for the brighter stars; scatter dots
 * for the dim ones. */
function Sparkle({
	cx,
	cy,
	size = 1,
	opacity = 1,
}: {
	cx: number;
	cy: number;
	size?: number;
	opacity?: number;
}) {
	return (
		<g transform={`translate(${cx} ${cy})`} opacity={opacity}>
			<ellipse rx={size * 2.4} ry={size * 0.35} fill='#ffffff' opacity={0.9} />
			<ellipse rx={size * 0.35} ry={size * 2.4} fill='#ffffff' opacity={0.9} />
			<circle r={size * 0.55} fill='#ffffff' />
		</g>
	);
}

function Moon({ x, y, phase = 0.6 }: { x: number; y: number; phase?: number }) {
	// phase: 0 = new, 0.5 = half, 1 = full. A second circle the color of the
	// night sky carves out the unlit side. Cheap, legible, no mask needed.
	const r = 11;
	const shadowOffset = r * (1 - phase) * 1.4;
	return (
		<g transform={`translate(${x} ${y})`}>
			{/* halo — radial glow that sits behind the disk */}
			<circle cx='0' cy='0' r={r * 2.4} fill='url(#moon-halo)' />
			{/* disk */}
			<circle cx='0' cy='0' r={r} fill='#f6f4ea' opacity={0.98} />
			{/* unlit side: a dark disk offset by the phase */}
			<circle cx={shadowOffset} cy='-1' r={r} fill='#0c1022' opacity={0.9} />
			{/* subtle crater stippling on the lit crescent */}
			<circle cx='-3' cy='-2' r='1.3' fill='#0c1022' opacity={0.09} />
			<circle cx='2' cy='3' r='0.9' fill='#0c1022' opacity={0.11} />
			<circle cx='-5' cy='3' r='0.6' fill='#0c1022' opacity={0.08} />
		</g>
	);
}

function NightScene() {
	return (
		<g>
			<Moon x={248} y={28} phase={0.72} />
			<Sparkle cx={40} cy={20} size={1.3} />
			<Star cx={70} cy={40} r={0.7} opacity={0.7} />
			<Sparkle cx={110} cy={16} size={1} opacity={0.9} />
			<Star cx={150} cy={32} r={0.5} opacity={0.55} />
			<Star cx={180} cy={52} r={0.6} opacity={0.6} />
			<Star cx={20} cy={62} r={0.5} opacity={0.5} />
			<Sparkle cx={200} cy={18} size={1.1} opacity={0.95} />
			<Star cx={290} cy={62} r={0.6} opacity={0.65} />
			<Star cx={130} cy={70} r={0.5} opacity={0.5} />
			<Star cx={260} cy={80} r={0.4} opacity={0.45} />
			<Star cx={85} cy={78} r={0.45} opacity={0.5} />
		</g>
	);
}

function DuskScene() {
	return (
		<g>
			<Moon x={250} y={32} phase={0.6} />
			<Sparkle cx={60} cy={22} size={0.95} opacity={0.7} />
			<Star cx={120} cy={14} r={0.6} opacity={0.55} />
			<Star cx={190} cy={28} r={0.5} opacity={0.5} />
			<Cloud
				x={80}
				y={76}
				scale={0.8}
				fill='url(#cloud-dusk)'
				opacity={0.6}
				highlight={false}
				shadow={false}
				distant
			/>
		</g>
	);
}
