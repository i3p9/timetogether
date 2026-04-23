import { useId } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, RotateCcw, X } from "lucide-react";

interface ScrubBarProps {
	offsetMinutes: number;
	expanded: boolean;
	onChangeOffset: (minutes: number) => void;
	onExpand: () => void;
	onCollapse: () => void;
	previewDate: Date;
	userTimezone: string;
	formatTime: (date: Date, timezone: string, is24Hour?: boolean) => string[];
}

const MIN_MIN = -12 * 60;
const MAX_MIN = 24 * 60;
const STEP = 15;

export function ScrubBar({
	offsetMinutes,
	expanded,
	onChangeOffset,
	onExpand,
	onCollapse,
	previewDate,
	userTimezone,
	formatTime,
}: ScrubBarProps) {
	const sliderId = useId();
	const active = offsetMinutes !== 0;
	const [timeStr, ampm] = formatTime(previewDate, userTimezone);
	const offsetLabel = formatOffsetLabel(offsetMinutes);

	return (
		<div className='scrub-bar-container'>
			<AnimatePresence initial={false} mode='wait'>
				{expanded ? (
					<motion.div
						key='expanded'
						initial={{ opacity: 0, y: 6 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: 6 }}
						transition={{ duration: 0.18 }}
						className='scrub-bar-panel flex items-center gap-3 rounded-2xl border border-white/15 bg-black/30 backdrop-blur-md px-3 py-2'
					>
						<div className='flex flex-col min-w-0 shrink-0 pr-1'>
							<span className='text-[10px] uppercase tracking-wide text-white/55'>
								{active ? "Planning" : "Your time"}
							</span>
							<span className='font-display text-base text-white leading-tight tabular-nums'>
								{timeStr}
								{ampm && (
									<span className='ml-0.5 text-xs font-normal opacity-80'>
										{ampm}
									</span>
								)}
							</span>
						</div>
						<input
							id={sliderId}
							type='range'
							min={MIN_MIN}
							max={MAX_MIN}
							step={STEP}
							value={offsetMinutes}
							onChange={(e) => onChangeOffset(Number(e.target.value))}
							aria-label='Scrub time offset'
							className='scrub-slider scrub-slider-dark flex-1 min-w-0'
						/>
						<span className='shrink-0 text-[11px] tabular-nums text-white/60 w-10 text-right'>
							{offsetLabel}
						</span>
						{active && (
							<button
								type='button'
								onClick={() => onChangeOffset(0)}
								aria-label='Reset to now'
								className='shrink-0 flex items-center gap-1 text-xs text-white/80 px-2 py-1 rounded-full hover:bg-white/10 native-button'
							>
								<RotateCcw size={12} />
								<span>Now</span>
							</button>
						)}
						<button
							type='button'
							onClick={onCollapse}
							aria-label='Close scrubber'
							className='shrink-0 p-1 text-white/60 hover:text-white native-button'
						>
							<X size={16} />
						</button>
					</motion.div>
				) : (
					<motion.div
						key='collapsed'
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.18 }}
						className='flex justify-end'
					>
						<button
							type='button'
							onClick={onExpand}
							className={`scrub-bar-trigger flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs backdrop-blur-md native-button ${
								active
									? "border-amber-200/40 bg-amber-300/20 text-amber-100"
									: "border-white/15 bg-white/10 text-white/85"
							}`}
						>
							<Clock size={12} />
							{active ? (
								<span>
									Planning{" "}
									<span className='font-display text-white'>
										{timeStr}
										{ampm ? ` ${ampm}` : ""}
									</span>
								</span>
							) : (
								<span>Plan a time</span>
							)}
						</button>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

function formatOffsetLabel(minutes: number): string {
	if (minutes === 0) return "now";
	const sign = minutes > 0 ? "+" : "−";
	const absMin = Math.abs(minutes);
	const h = Math.floor(absMin / 60);
	const m = absMin % 60;
	if (m === 0) return `${sign}${h}h`;
	return `${sign}${h}:${m.toString().padStart(2, "0")}`;
}
