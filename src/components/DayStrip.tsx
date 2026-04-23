import { useMemo } from "react";
import { SKY_HORIZON_BY_HOUR } from "../utils/skyColor";

interface DayStripProps {
	/** Fractional hour 0–24 in the friend's local time. */
	fractionalHour: number;
	/** True when the parent card's sky is dim; flips marker ink to light. */
	isDark: boolean;
}

const GRADIENT = `linear-gradient(to right, ${SKY_HORIZON_BY_HOUR.map(
	(hex, i) => `${hex} ${((i / 24) * 100).toFixed(2)}%`
).join(", ")})`;

export function DayStrip({ fractionalHour, isDark }: DayStripProps) {
	const markerStyle = useMemo(
		() => ({
			left: `${(fractionalHour / 24) * 100}%`,
			background: isDark ? "#ffffff" : "#0c1022",
		}),
		[fractionalHour, isDark]
	);

	return (
		<div
			className='day-strip pointer-events-none absolute bottom-1.5 left-3 right-3 h-[6px] rounded-full overflow-hidden'
			aria-hidden='true'
		>
			<div
				className='absolute inset-0 rounded-full'
				style={{ background: GRADIENT }}
			/>
			<div
				className='absolute top-[-2px] bottom-[-2px] w-[2px] rounded-full'
				style={markerStyle}
			/>
		</div>
	);
}
