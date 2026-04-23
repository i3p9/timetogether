import { useMemo, type CSSProperties } from "react";
import { getCountryFlag, getCountryForTimezone } from "../utils/countryFlags";
import { formatOffset, getRelativeOffsetMinutes } from "../utils/offset";
import { getSkyColors } from "../utils/skyColor";
import { DragGrip } from "./DragGrip";
import { DayStrip } from "./DayStrip";
import { SkyDecor } from "./SkyDecor";
import type { Friend } from "../types";

interface FriendCardProps {
	friend: Friend;
	currentTime: Date;
	formatTime: (
		date: Date,
		timezone: string,
		is24Hour?: boolean
	) => Array<string>;
	getTimeOfDay: (date: Date, timezone: string) => Array<string>;
	skyGradient: boolean;
	showDayStrip: boolean;
	longPressActive: boolean;
	longPressProps: Record<string, unknown>;
	dragHandleProps?: {
		onPointerDown: (e: React.PointerEvent) => void;
	};
}

const LEGACY_COLOR_MAP: Record<string, string> = {
	red: "text-red-500",
	green: "text-green-600",
	amber: "text-amber-600",
	yellow: "text-yellow-600",
	orange: "text-orange-500",
};

export function FriendCard({
	friend,
	currentTime,
	formatTime,
	getTimeOfDay,
	skyGradient,
	showDayStrip,
	longPressActive,
	longPressProps,
	dragHandleProps,
}: FriendCardProps) {
	const [time, ampm] = formatTime(currentTime, friend.timezone);
	const [timeOfDay, legacyColor] = getTimeOfDay(currentTime, friend.timezone);

	// Gate sky recomputation to minute precision — the math is cheap, but this
	// keeps the CSS transition stable and avoids per-second style churn.
	const minuteKey = Math.floor(currentTime.getTime() / 60000);
	const sky = useMemo(
		() => getSkyColors(currentTime, friend.timezone),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[minuteKey, friend.timezone]
	);

	const relativeDay = useMemo(
		() => getDateForTimezone(currentTime, friend.timezone),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[minuteKey, friend.timezone]
	);

	const cardStyle: CSSProperties = skyGradient
		? ({
				"--sky-top": sky.top,
				"--sky-mid": sky.mid,
				"--sky-bottom": sky.bottom,
			} as CSSProperties)
		: {};

	const flag = getCountryFlag(getCountryForTimezone(friend.timezone));
	const location =
		friend.customLocation ||
		friend.timezoneDisplay ||
		friend.timezone.replace("_", " ");

	return (
		<div
			data-friend-id={friend.id}
			data-dark={skyGradient && sky.isDark ? "true" : "false"}
			className={`friend-card relative overflow-hidden rounded-2xl border border-white/10 px-3 py-2.5 cursor-pointer select-none long-press-card ${
				skyGradient ? "friend-card-sky" : "friend-card-flat"
			} ${longPressActive ? "long-press-active" : ""}`}
			style={cardStyle}
			{...longPressProps}
		>
			{skyGradient && <SkyDecor fractionalHour={sky.fractionalHour} />}
			{skyGradient && showDayStrip && (
				<DayStrip fractionalHour={sky.fractionalHour} isDark={sky.isDark} />
			)}

			<div className='friend-card-body relative flex items-center justify-between gap-3'>
				<div className='flex-1 min-w-0'>
					<h3 className='friend-card-name font-display text-2xl font-medium tracking-tight m-0 truncate'>
						{friend.name}
					</h3>
					<div className='friend-card-meta flex items-center gap-1 text-sm mb-1'>
						<span>{flag}</span>
						<span className='truncate'>{location}</span>
					</div>
					<div
						className={`text-xs font-medium ${
							skyGradient
								? "friend-card-tod"
								: (LEGACY_COLOR_MAP[legacyColor] ?? "text-gray-500")
						}`}
					>
						{timeOfDay}
					</div>
				</div>

				<div className='text-right flex flex-col items-end gap-1 shrink-0'>
					<span className='friend-card-time font-display text-3xl font-medium tabular-nums tracking-tight leading-none'>
						{time}
						<span className='ml-1 text-sm font-normal opacity-80'>
							{ampm ?? null}
						</span>
					</span>
					<span className='friend-card-date text-sm opacity-80'>
						{relativeDay[0]} <span className='text-xs'>{relativeDay[1]}</span>
					</span>
				</div>

				{dragHandleProps && (
					<button
						type='button'
						aria-label={`Reorder ${friend.name}`}
						className='friend-card-handle -mr-1 p-1 touch-none cursor-grab active:cursor-grabbing opacity-40 hover:opacity-80 transition-opacity'
						onPointerDown={dragHandleProps.onPointerDown}
						onMouseDown={(e) => e.stopPropagation()}
						onTouchStart={(e) => e.stopPropagation()}
					>
						<DragGrip size={18} />
					</button>
				)}
			</div>
		</div>
	);
}

function getDateForTimezone(date: Date, timezone: string): [string, string] {
	const userDate = new Date().toDateString();
	const friendDate = new Date(
		date.toLocaleString("en-US", { timeZone: timezone })
	).toDateString();

	const offsetText = formatOffset(getRelativeOffsetMinutes(timezone, date));

	if (friendDate === userDate) return ["Today", offsetText];

	const tomorrow = new Date();
	tomorrow.setDate(tomorrow.getDate() + 1);
	if (friendDate === tomorrow.toDateString()) return ["Tomorrow", offsetText];

	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	if (friendDate === yesterday.toDateString()) return ["Yesterday", offsetText];

	const formatted = new Date(
		date.toLocaleString("en-US", { timeZone: timezone })
	).toLocaleDateString("en-US", {
		timeZone: timezone,
		month: "short",
		day: "numeric",
	});
	return [formatted, offsetText];
}
