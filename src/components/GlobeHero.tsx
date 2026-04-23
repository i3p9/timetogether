import { lazy, Suspense } from "react";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Plus } from "lucide-react";
import { getCountryFlag, getCountryForTimezone } from "../utils/countryFlags";
import { ScrubBar } from "./ScrubBar";
import type { Friend, GlobeFrameRate } from "../types";

const Globe = lazy(() => import("./Globe").then((m) => ({ default: m.Globe })));

interface GlobeHeroProps {
	friends: Friend[];
	currentTime: Date;
	globeFrameRate: GlobeFrameRate;
	formatTime: (
		date: Date,
		timezone: string,
		is24Hour?: boolean
	) => Array<string>;
	getUserTimezone: () => string;
	onSettingsToggle: () => void;
	onMarkerTap?: (friendId: string) => void;
	onAddFriend: () => void;
	scrubOffsetMinutes: number;
	scrubExpanded: boolean;
	onScrubChange: (minutes: number) => void;
	onScrubExpand: () => void;
	onScrubCollapse: () => void;
}

export function GlobeHero({
	friends,
	currentTime,
	globeFrameRate,
	formatTime,
	getUserTimezone,
	onSettingsToggle,
	onMarkerTap,
	onAddFriend,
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
		<section className='globe-section relative w-full h-[38vh] min-h-[260px] overflow-hidden'>
			<Suspense fallback={<div className='w-full h-full' />}>
				<motion.div
					className='absolute inset-0'
					initial={{ opacity: 0, scale: 0.94 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
				>
					<Globe
						friends={friends}
						currentTime={currentTime}
						frameRateLimit={globeFrameRate}
						userTimezone={userTz}
						onMarkerTap={onMarkerTap}
					/>
				</motion.div>
			</Suspense>

			<motion.div
				className='absolute top-3 left-4 text-white/90 globe-corner-clock z-10 pointer-events-none'
				initial={{ opacity: 0, y: -6 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, delay: 0.35, ease: "easeOut" }}
			>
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
			</motion.div>

			<motion.button
				type='button'
				onClick={onSettingsToggle}
				aria-label='Settings'
				className='absolute top-3 right-3 z-10 p-2 w-10 h-10 rounded-full bg-white/10 backdrop-blur border border-white/10 text-white/90 flex items-center justify-center native-button'
				initial={{ opacity: 0, y: -6 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, delay: 0.4, ease: "easeOut" }}
			>
				<SettingsIcon size={18} />
			</motion.button>

			<motion.div
				className='absolute bottom-2 left-3 right-3 z-10'
				initial={{ opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, delay: 0.5, ease: "easeOut" }}
			>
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
			</motion.div>

			<motion.div
				className='absolute bottom-2 left-3 z-20'
				initial={{ opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, delay: 0.55, ease: "easeOut" }}
			>
				<button
					type='button'
					onClick={onAddFriend}
					aria-label='Add timezone'
					className={`flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 text-white/85 px-3 py-1.5 text-xs backdrop-blur-md native-button transition-opacity duration-200 ${
						scrubExpanded ? "opacity-0 pointer-events-none" : "opacity-100"
					}`}
				>
					<Plus size={12} />
					<span>Add</span>
				</button>
			</motion.div>
		</section>
	);
}
