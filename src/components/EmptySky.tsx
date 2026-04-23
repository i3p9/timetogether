interface EmptySkyProps {
	size?: number;
	className?: string;
}

// Empty-state illustration. A small dotted globe (echoing the planned
// Phase 5 globe hero) under a warm halo, with two faint orbiting dots —
// the friends who will arrive once the user adds someone.
export function EmptySky({ size = 140, className }: EmptySkyProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 140 140'
			fill='none'
			className={className}
			aria-hidden='true'
		>
			{/* Soft halo */}
			<defs>
				<radialGradient id='empty-sky-halo' cx='50%' cy='50%' r='50%'>
					<stop offset='0%' stopColor='currentColor' stopOpacity='0.18' />
					<stop offset='60%' stopColor='currentColor' stopOpacity='0.05' />
					<stop offset='100%' stopColor='currentColor' stopOpacity='0' />
				</radialGradient>
			</defs>
			<circle cx='70' cy='70' r='62' fill='url(#empty-sky-halo)' />

			{/* Globe outline */}
			<circle
				cx='70'
				cy='70'
				r='34'
				stroke='currentColor'
				strokeOpacity='0.5'
				strokeWidth='1.25'
			/>

			{/* Latitude curves (suggest a sphere) */}
			<path
				d='M36 70 Q70 80 104 70'
				stroke='currentColor'
				strokeOpacity='0.3'
				strokeWidth='1'
				fill='none'
			/>
			<path
				d='M40 56 Q70 64 100 56'
				stroke='currentColor'
				strokeOpacity='0.22'
				strokeWidth='1'
				fill='none'
			/>
			<path
				d='M40 84 Q70 92 100 84'
				stroke='currentColor'
				strokeOpacity='0.22'
				strokeWidth='1'
				fill='none'
			/>

			{/* Longitude curve */}
			<ellipse
				cx='70'
				cy='70'
				rx='14'
				ry='34'
				stroke='currentColor'
				strokeOpacity='0.3'
				strokeWidth='1'
			/>

			{/* Dotted "land" — a few hand-placed dots so it doesn't look procedural */}
			{[
				[58, 58, 1.4],
				[64, 54, 1],
				[78, 60, 1.6],
				[82, 66, 1],
				[60, 72, 1.2],
				[72, 78, 1.4],
				[80, 80, 1],
				[54, 80, 1],
				[88, 72, 1.2],
				[66, 84, 1],
			].map(([cx, cy, r], i) => (
				<circle
					key={i}
					cx={cx}
					cy={cy}
					r={r}
					fill='currentColor'
					opacity='0.55'
				/>
			))}

			{/* Two faint orbiting markers — the friends-to-be */}
			<circle cx='28' cy='42' r='2.5' fill='currentColor' opacity='0.4' />
			<circle cx='112' cy='96' r='2.5' fill='currentColor' opacity='0.4' />
		</svg>
	);
}
