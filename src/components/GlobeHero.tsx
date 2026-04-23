import { lazy, Suspense } from "react";
import { Settings as SettingsIcon } from "lucide-react";
import { getCountryFlag, getCountryForTimezone } from "../utils/countryFlags";
import { ScrubBar } from "./ScrubBar";
import type { Friend } from "../types";

const Globe = lazy(() => import("./Globe").then((m) => ({ default: m.Globe })));

interface GlobeHeroProps {
	friends: Friend[];
	currentTime: Date;
	formatTime: (
		date: Date,
		timezone: string,
		is24Hour?: boolean
	) => Array<string>;
	getUserTimezone: () => string;
	onSettingsToggle: () => void;
	onMarkerTap?: (friendId: string) => void;
	scrubOffsetMinutes: number;
	scrubExpanded: boolean;
	onScrubChange: (minutes: number) => void;
	onScrubExpand: () => void;
	onScrubCollapse: () => void;
}

export function GlobeHero({
	friends,
	currentTime,
	formatTime,
	getUserTimezone,
	onSettingsToggle,
	onMarkerTap,
	scrubOffsetMinutes,
	scrubExpanded,
	onScrubChange,
	onScrubExpand,
	onScrubCollapse,
}: GlobeHeroProps) {
	const userTz = getUserTimezone();
	const [time, ampm] = formatTime(currentTime, userTz);
	const country = getCountryForTimezone(userTz);
	const cityLabel = userTz.split("/").pop()?.replace("_", " ") ?? userTz;

	return (
		<section className='globe-section relative w-full h-[42vh] min-h-[280px] overflow-hidden'>
			<Suspense fallback={<div className='w-full h-full' />}>
				<Globe
					friends={friends}
					currentTime={currentTime}
					userTimezone={userTz}
					onMarkerTap={onMarkerTap}
				/>
			</Suspense>

			<div className='absolute top-3 left-4 text-white/90 globe-corner-clock z-10 pointer-events-none'>
				<div className='font-display text-2xl font-medium leading-none'>
					{time}
					{ampm && (
						<span className='ml-1 text-xs font-normal opacity-80'>{ampm}</span>
					)}
				</div>
				<div className='flex items-center gap-1 text-[11px] opacity-70 mt-1'>
					<span>{getCountryFlag(country)}</span>
					<span>{cityLabel}</span>
				</div>
			</div>

			<button
				type='button'
				onClick={onSettingsToggle}
				aria-label='Settings'
				className='absolute top-3 right-3 z-10 p-2 w-10 h-10 rounded-full bg-white/10 backdrop-blur border border-white/10 text-white/90 flex items-center justify-center native-button'
			>
				<SettingsIcon size={18} />
			</button>

			<div className='absolute bottom-2 left-3 right-3 z-10'>
				<ScrubBar
					offsetMinutes={scrubOffsetMinutes}
					expanded={scrubExpanded}
					onChangeOffset={onScrubChange}
					onExpand={onScrubExpand}
					onCollapse={onScrubCollapse}
					previewDate={currentTime}
					userTimezone={userTz}
					formatTime={formatTime}
				/>
			</div>
		</section>
	);
}
