import { useState, useEffect, useRef, Fragment } from "react";
import { X } from "lucide-react";
import type { Friend } from "../types";
import type { TimezoneRecord } from "../data/types";
import {
	createSearch,
	type SearchEngine,
	type SearchResult,
} from "../search";
import { getCountryFlag } from "../utils/countryFlags";
import { formatOffset, getOffsetMinutes } from "../utils/offset";

interface FriendModalProps {
	showModal: boolean;
	editingFriend: Friend | null;
	friendName: string;
	setFriendName: (name: string) => void;
	selectedTimezone: TimezoneRecord | null;
	setSelectedTimezone: (tz: TimezoneRecord | null) => void;
	timezoneSearch: string;
	setTimezoneSearch: (search: string) => void;
	customLocation: string;
	setCustomLocation: (location: string) => void;
	showTimezoneDropdown: boolean;
	setShowTimezoneDropdown: (show: boolean) => void;
	onSave: () => void;
	onClose: () => void;
}

const DEBOUNCE_MS = 80;
const RESULT_LIMIT = 20;

export function FriendModal({
	showModal,
	editingFriend,
	friendName,
	setFriendName,
	selectedTimezone,
	setSelectedTimezone,
	timezoneSearch,
	setTimezoneSearch,
	customLocation,
	setCustomLocation,
	showTimezoneDropdown,
	setShowTimezoneDropdown,
	onSave,
	onClose,
}: FriendModalProps) {
	const [isVisible, setIsVisible] = useState(false);
	const [isClosing, setIsClosing] = useState(false);

	const [engine, setEngine] = useState<SearchEngine | null>(null);
	const [results, setResults] = useState<SearchResult[]>([]);
	const [activeIndex, setActiveIndex] = useState(0);
	// Re-render every minute so result rows' local times stay fresh.
	const [tick, setTick] = useState(0);
	const debounceRef = useRef<number | null>(null);
	const dropdownRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		if (showModal) {
			setIsVisible(true);
			setIsClosing(false);
		} else if (isVisible) {
			setIsClosing(true);
			const timer = setTimeout(() => {
				setIsVisible(false);
				setIsClosing(false);
			}, 300);
			return () => clearTimeout(timer);
		}
	}, [showModal, isVisible]);

	// Lazy-load the search engine when the modal first opens.
	useEffect(() => {
		if (!showModal || engine) return;
		let cancelled = false;
		createSearch().then((e) => {
			if (!cancelled) setEngine(e);
		});
		return () => {
			cancelled = true;
		};
	}, [showModal, engine]);

	// Debounced query.
	useEffect(() => {
		if (!engine) return;
		if (debounceRef.current !== null) {
			window.clearTimeout(debounceRef.current);
		}
		debounceRef.current = window.setTimeout(() => {
			setResults(engine.query(timezoneSearch, RESULT_LIMIT));
			setActiveIndex(0);
		}, DEBOUNCE_MS);
		return () => {
			if (debounceRef.current !== null) {
				window.clearTimeout(debounceRef.current);
				debounceRef.current = null;
			}
		};
	}, [engine, timezoneSearch]);

	useEffect(() => {
		if (!showTimezoneDropdown) return;
		const interval = window.setInterval(() => setTick((t) => t + 1), 60_000);
		return () => window.clearInterval(interval);
	}, [showTimezoneDropdown]);

	useEffect(() => {
		const row = dropdownRef.current?.querySelector<HTMLElement>(
			`[data-row-index="${activeIndex}"]`
		);
		row?.scrollIntoView({ block: "nearest" });
	}, [activeIndex]);

	if (!isVisible) return null;

	const handleClose = () => {
		setIsClosing(true);
		setTimeout(() => {
			onClose();
		}, 50);
	};

	const handleBackdropClick = (e: React.MouseEvent) => {
		if (e.target === e.currentTarget) {
			handleClose();
		}
	};

	const pickResult = (result: SearchResult) => {
		setSelectedTimezone(result.record);
		setTimezoneSearch(result.record.displayName);
		setShowTimezoneDropdown(false);
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (!showTimezoneDropdown || results.length === 0) {
			if (e.key === "ArrowDown" && results.length > 0) {
				setShowTimezoneDropdown(true);
				e.preventDefault();
			}
			return;
		}
		if (e.key === "ArrowDown") {
			setActiveIndex((i) => Math.min(i + 1, results.length - 1));
			e.preventDefault();
		} else if (e.key === "ArrowUp") {
			setActiveIndex((i) => Math.max(i - 1, 0));
			e.preventDefault();
		} else if (e.key === "Enter") {
			const hit = results[activeIndex];
			if (hit) {
				pickResult(hit);
				e.preventDefault();
			}
		} else if (e.key === "Escape") {
			setShowTimezoneDropdown(false);
			e.preventDefault();
		}
	};

	const isDesktop = window.innerWidth >= 768;

	return (
		<div
			className={`fixed inset-0 bg-black/30 backdrop-blur-sm flex items-end justify-center z-50 md:items-center ${
				isClosing ? "modal-backdrop-exit" : "modal-backdrop-enter"
			}`}
			onClick={handleBackdropClick}
		>
			<div
				className={`bg-white/95 backdrop-blur w-full max-w-md rounded-t-3xl md:rounded-3xl max-h-[80vh] overflow-y-auto border border-gray-100/50 ios-card native-scroll ${
					isClosing
						? isDesktop
							? "modal-content-exit-desktop"
							: "modal-content-exit"
						: isDesktop
							? "modal-content-enter-desktop"
							: "modal-content-enter"
				}`}
				onClick={(e) => e.stopPropagation()}
			>
				<div className='flex justify-between items-center p-6 pb-4 border-b border-gray-100'>
					<h3 className='m-0 text-lg font-medium'>
						{editingFriend ? "Edit Entry" : "Add New"}
					</h3>
					<button
						className='bg-gray-100/80 border-none text-gray-600 cursor-pointer p-2 flex items-center justify-center rounded-full w-8 h-8 native-button'
						onClick={handleClose}
					>
						<X size={16} />
					</button>
				</div>
				<div className='p-6'>
					<div className='mb-6'>
						<label
							className='block mb-2 font-medium text-black'
							htmlFor='friendName'
						>
							Name
						</label>
						<input
							type='text'
							id='friendName'
							value={friendName}
							onChange={(e) => setFriendName(e.target.value)}
							placeholder="Enter place / person's name"
							className='w-full p-4 bg-gray-50/80 border border-gray-200/50 rounded-2xl text-base focus:outline-none focus:border-sky-600 focus:bg-white backdrop-blur'
						/>
					</div>
					<div className='mb-6'>
						<label
							className='block mb-2 font-medium text-black'
							htmlFor='friendTimezone'
						>
							Timezone
						</label>
						<div className='relative'>
							<input
								type='text'
								id='friendTimezone'
								value={timezoneSearch}
								onChange={(e) => {
									setTimezoneSearch(e.target.value);
									setShowTimezoneDropdown(true);
									setSelectedTimezone(null);
								}}
								onFocus={() => setShowTimezoneDropdown(true)}
								onKeyDown={handleKeyDown}
								placeholder='Search for timezone or city'
								autoComplete='off'
								className='w-full p-4 bg-gray-50/80 border border-gray-200/50 rounded-2xl text-base focus:outline-none focus:border-sky-600 focus:bg-white backdrop-blur'
							/>
							{showTimezoneDropdown && (
								<div
									ref={dropdownRef}
									className='absolute top-full left-0 right-0 bg-white/95 backdrop-blur border border-gray-200/50 rounded-2xl mt-2 max-h-72 overflow-y-auto z-50 native-scroll shadow-lg'
								>
									{engine === null ? (
										<div className='p-4 text-sm text-gray-500'>Loading…</div>
									) : results.length === 0 ? (
										<div className='p-4 text-sm text-gray-500'>No matches</div>
									) : (
										results.map((r, i) => (
											<ResultRow
												key={r.record.id}
												index={i}
												result={r}
												active={i === activeIndex}
												tick={tick}
												onPick={() => pickResult(r)}
												onHover={() => setActiveIndex(i)}
												isFirst={i === 0}
												isLast={i === results.length - 1}
											/>
										))
									)}
								</div>
							)}
						</div>
					</div>
					<div className='mb-6'>
						<label
							className='block mb-2 font-medium text-black'
							htmlFor='customLocation'
						>
							Custom Display Location (Optional)
						</label>
						<input
							type='text'
							id='customLocation'
							value={customLocation}
							onChange={(e) => setCustomLocation(e.target.value)}
							placeholder="e.g., John's City, My Home"
							className='w-full p-4 bg-gray-50/80 border border-gray-200/50 rounded-2xl text-base focus:outline-none focus:border-sky-600 focus:bg-white backdrop-blur'
						/>
						<div className='text-xs text-gray-500 mt-1'>
							Leave blank to use "
							{selectedTimezone?.displayName || "default location"}"
						</div>
					</div>
				</div>
				<div className='flex gap-3 p-6 pt-4'>
					<button
						className='flex-1 p-4 rounded-2xl text-base cursor-pointer bg-gray-100/80 border-none text-gray-600 backdrop-blur native-button'
						onClick={handleClose}
					>
						Cancel
					</button>
					<button
						className='flex-1 p-4 rounded-2xl text-base cursor-pointer bg-sky-500 border-none text-white native-button shadow-lg shadow-sky-300/25'
						onClick={onSave}
					>
						Save
					</button>
				</div>
			</div>
		</div>
	);
}

interface ResultRowProps {
	index: number;
	result: SearchResult;
	active: boolean;
	// Re-render signal for the local-time clock; not otherwise read.
	tick: number;
	onPick: () => void;
	onHover: () => void;
	isFirst: boolean;
	isLast: boolean;
}

function ResultRow({
	index,
	result,
	active,
	tick,
	onPick,
	onHover,
	isFirst,
	isLast,
}: ResultRowProps) {
	const { record, label, ranges } = result;
	void tick;
	const offsetText = `GMT${formatOffset(getOffsetMinutes(record.id))}`;
	const localTime = new Intl.DateTimeFormat("en-US", {
		timeZone: record.id,
		hour: "numeric",
		minute: "2-digit",
		hour12: true,
	}).format(new Date());

	return (
		<div
			data-row-index={index}
			onClick={onPick}
			onMouseMove={onHover}
			className={`p-3 cursor-pointer border-b border-gray-100/50 last:border-b-0 native-button ${
				active ? "bg-sky-50" : "hover:bg-gray-50/80"
			} ${isFirst ? "rounded-t-2xl" : ""} ${isLast ? "rounded-b-2xl" : ""}`}
		>
			<div className='flex items-center gap-2'>
				<span className='text-base leading-none'>
					{getCountryFlag(record.countryCode || record.country)}
				</span>
				<span className='font-medium text-black truncate'>
					<Highlighted text={label} ranges={ranges} />
				</span>
				<span className='text-xs text-gray-400 truncate'>
					· {record.country}
				</span>
			</div>
			<div className='flex items-center justify-between mt-1 text-xs text-gray-500'>
				<span className='truncate'>{record.id}</span>
				<span className='flex items-center gap-2 shrink-0 ml-2'>
					<span>{offsetText}</span>
					<span className='font-mono text-gray-700'>{localTime}</span>
				</span>
			</div>
		</div>
	);
}

function Highlighted({ text, ranges }: { text: string; ranges: number[] }) {
	if (ranges.length === 0) return <>{text}</>;
	const parts: React.ReactNode[] = [];
	let cursor = 0;
	for (let i = 0; i < ranges.length; i += 2) {
		const start = ranges[i];
		const end = ranges[i + 1];
		if (start > cursor) parts.push(text.slice(cursor, start));
		parts.push(
			<mark
				key={`${start}-${end}`}
				className='bg-sky-100 text-sky-900 rounded px-0.5'
			>
				{text.slice(start, end)}
			</mark>
		);
		cursor = end;
	}
	if (cursor < text.length) parts.push(text.slice(cursor));
	return (
		<>
			{parts.map((p, i) => (
				<Fragment key={i}>{p}</Fragment>
			))}
		</>
	);
}
