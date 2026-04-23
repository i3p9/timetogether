import { useState, useEffect, useRef, Fragment } from "react";
import { MapPin, Monitor, Clock } from "lucide-react";
import type { Friend } from "../types";
import type { TimezoneRecord } from "../data/types";
import { createSearch, type SearchEngine, type SearchResult } from "../search";
import { getTimezoneRecord } from "../data/timezones";
import { findNearestTimezone, getCurrentPosition } from "../utils/geo";
import { getCountryFlag } from "../utils/countryFlags";
import { formatOffset, getOffsetMinutes } from "../utils/offset";
import { storage } from "../storage";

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
	const [recents, setRecents] = useState<TimezoneRecord[]>([]);
	const [geoState, setGeoState] = useState<"idle" | "loading" | "error">(
		"idle"
	);
	const debounceRef = useRef<number | null>(null);
	const dropdownRef = useRef<HTMLDivElement | null>(null);
	// iOS Safari fires a delayed click (~300 ms) at the tap location after a
	// touch. If the tap opened this modal, that delayed click lands on the
	// freshly-mounted backdrop and closes it instantly. Latch the open
	// timestamp and ignore backdrop clicks inside that window.
	const openedAtRef = useRef<number>(0);

	useEffect(() => {
		if (showModal) {
			setIsVisible(true);
			setIsClosing(false);
			openedAtRef.current = Date.now();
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

	// Hydrate recents when the modal opens.
	useEffect(() => {
		if (!showModal) return;
		const ids = storage.loadRecentTimezones();
		const records = ids
			.map((id) => getTimezoneRecord(id))
			.filter((r): r is TimezoneRecord => r !== undefined);
		setRecents(records);
		setGeoState("idle");
	}, [showModal]);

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
		if (Date.now() - openedAtRef.current < 400) return;
		if (e.target === e.currentTarget) {
			handleClose();
		}
	};

	const pickRecord = (record: TimezoneRecord) => {
		setSelectedTimezone(record);
		setTimezoneSearch(record.displayName);
		setShowTimezoneDropdown(false);
		storage.pushRecentTimezone(record.id);
	};

	const pickResult = (result: SearchResult) => {
		pickRecord(result.record);
	};

	const pickBrowserTimezone = () => {
		const id = Intl.DateTimeFormat().resolvedOptions().timeZone;
		const record = getTimezoneRecord(id);
		if (record) pickRecord(record);
	};

	const pickCurrentLocation = async () => {
		setGeoState("loading");
		try {
			const pos = await getCurrentPosition();
			const record = await findNearestTimezone(
				pos.coords.latitude,
				pos.coords.longitude
			);
			if (record) {
				pickRecord(record);
				setGeoState("idle");
			} else {
				setGeoState("error");
			}
		} catch {
			setGeoState("error");
		}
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
			className={`fixed inset-0 bg-black/50 backdrop-blur-sm flex items-end justify-center z-50 md:items-center ${
				isClosing ? "modal-backdrop-exit" : "modal-backdrop-enter"
			}`}
			onClick={handleBackdropClick}
		>
			<div
				className={`modal-surface w-full max-w-md rounded-t-3xl md:rounded-3xl max-h-[85vh] flex flex-col overflow-hidden border border-white/10 native-scroll ${
					isClosing
						? isDesktop
							? "modal-content-exit-desktop"
							: "modal-content-exit"
						: isDesktop
							? "modal-content-enter-desktop"
							: "modal-content-enter"
				}`}
			>
				<div className='md:hidden flex justify-center pt-2 pb-1'>
					<span className='block w-9 h-1 rounded-full bg-white/20' />
				</div>
				<div className='flex items-center justify-between px-4 py-3 border-b border-white/10'>
					<button
						type='button'
						onClick={handleClose}
						className='text-sky-300 text-base font-normal native-button touch-manipulation px-1 -mx-1'
					>
						Cancel
					</button>
					<h3 className='m-0 text-[17px] font-semibold text-white'>
						{editingFriend ? "Edit" : "Add New"}
					</h3>
					<button
						type='button'
						disabled={!friendName.trim() || !selectedTimezone}
						onClick={() => {
							if (!friendName.trim() || !selectedTimezone) return;
							onSave();
						}}
						className={`text-base native-button touch-manipulation px-1 -mx-1 transition-colors ${
							!friendName.trim() || !selectedTimezone
								? "text-white/30 font-normal cursor-not-allowed"
								: "text-sky-300 font-semibold"
						}`}
					>
						Save
					</button>
				</div>
				<div className='flex-1 overflow-y-auto native-scroll px-4 pt-5 pb-6 space-y-5'>
					<section>
						<label
							className='block mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-white/50'
							htmlFor='friendName'
						>
							Name
						</label>
						<div className='modal-field px-4 py-3.5'>
							<input
								type='text'
								id='friendName'
								value={friendName}
								onChange={(e) => setFriendName(e.target.value)}
								placeholder="Enter place / person's name"
								className='w-full bg-transparent border-none text-base text-white placeholder:text-white/30 focus:outline-none'
							/>
						</div>
					</section>
					<section>
						<label
							className='block mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-white/50'
							htmlFor='friendTimezone'
						>
							Timezone
						</label>
						<div className='relative'>
							<div className='modal-field px-4 py-3.5'>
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
									className='w-full bg-transparent border-none text-base text-white placeholder:text-white/30 focus:outline-none'
								/>
							</div>
							{showTimezoneDropdown && (
								<div
									ref={dropdownRef}
									className='modal-dropdown absolute top-full left-0 right-0 rounded-2xl mt-2 max-h-80 overflow-y-auto z-50 native-scroll'
								>
									{timezoneSearch.trim() === "" ? (
										<QuickActions
											recents={recents}
											geoState={geoState}
											tick={tick}
											onBrowserTz={pickBrowserTimezone}
											onCurrentLocation={pickCurrentLocation}
											onPickRecord={pickRecord}
										/>
									) : engine === null ? (
										<div className='p-4 text-sm text-white/50'>Loading…</div>
									) : results.length === 0 ? (
										<div className='p-4 text-sm text-white/50'>No matches</div>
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
					</section>
					<section>
						<label
							className='block mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-white/50'
							htmlFor='customLocation'
						>
							Custom Display Location
						</label>
						<div className='modal-field px-4 py-3.5'>
							<input
								type='text'
								id='customLocation'
								value={customLocation}
								onChange={(e) => setCustomLocation(e.target.value)}
								placeholder="e.g., John's City, My Home"
								className='w-full bg-transparent border-none text-base text-white placeholder:text-white/30 focus:outline-none'
							/>
						</div>
						<div className='text-[13px] text-white/40 mt-2 px-1'>
							Leave blank to use "
							{selectedTimezone?.displayName || "default location"}"
						</div>
					</section>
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
		<button
			type='button'
			data-row-index={index}
			onClick={onPick}
			onMouseMove={onHover}
			className={`w-full text-left block p-3 border-b border-white/8 last:border-b-0 native-button touch-manipulation ${
				active ? "bg-white/10" : "hover:bg-white/5"
			} ${isFirst ? "rounded-t-2xl" : ""} ${isLast ? "rounded-b-2xl" : ""}`}
		>
			<div className='flex items-center gap-2'>
				<span className='text-base leading-none'>
					{getCountryFlag(record.countryCode || record.country)}
				</span>
				<span className='font-medium text-white truncate'>
					<Highlighted text={label} ranges={ranges} />
				</span>
				<span className='text-xs text-white/40 truncate'>
					· {record.country}
				</span>
			</div>
			<div className='flex items-center justify-between mt-1 text-xs text-white/50'>
				<span className='truncate'>{record.id}</span>
				<span className='flex items-center gap-2 shrink-0 ml-2'>
					<span>{offsetText}</span>
					<span className='font-mono text-white/80'>{localTime}</span>
				</span>
			</div>
		</button>
	);
}

interface QuickActionsProps {
	recents: TimezoneRecord[];
	geoState: "idle" | "loading" | "error";
	tick: number;
	onBrowserTz: () => void;
	onCurrentLocation: () => void;
	onPickRecord: (record: TimezoneRecord) => void;
}

function QuickActions({
	recents,
	geoState,
	tick,
	onBrowserTz,
	onCurrentLocation,
	onPickRecord,
}: QuickActionsProps) {
	const browserTzId = Intl.DateTimeFormat().resolvedOptions().timeZone;
	const browserTzRecord = getTimezoneRecord(browserTzId);

	return (
		<div className='py-1'>
			<button
				type='button'
				onClick={onCurrentLocation}
				disabled={geoState === "loading"}
				className='w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-white/5 native-button border-b border-white/8 disabled:opacity-60'
			>
				<MapPin size={16} className='text-sky-300 shrink-0' />
				<div className='flex-1 min-w-0'>
					<div className='font-medium text-sm text-white'>
						Use my current location
					</div>
					{geoState === "loading" && (
						<div className='text-xs text-white/50'>Detecting…</div>
					)}
					{geoState === "error" && (
						<div className='text-xs text-red-400'>
							Couldn't get your location
						</div>
					)}
				</div>
			</button>
			<button
				type='button'
				onClick={onBrowserTz}
				className='w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-white/5 native-button border-b border-white/8'
			>
				<Monitor size={16} className='text-sky-300 shrink-0' />
				<div className='flex-1 min-w-0'>
					<div className='font-medium text-sm text-white'>
						Use browser timezone
					</div>
					<div className='text-xs text-white/50 truncate'>
						{browserTzRecord?.displayName || browserTzId}
					</div>
				</div>
			</button>
			{recents.length > 0 && (
				<>
					<div className='px-4 pt-3 pb-1 text-[11px] uppercase tracking-wide text-white/40 font-medium flex items-center gap-1'>
						<Clock size={10} />
						<span>Recent</span>
					</div>
					{recents.map((r) => (
						<RecentRow
							key={r.id}
							record={r}
							tick={tick}
							onPick={() => onPickRecord(r)}
						/>
					))}
				</>
			)}
		</div>
	);
}

function RecentRow({
	record,
	tick,
	onPick,
}: {
	record: TimezoneRecord;
	tick: number;
	onPick: () => void;
}) {
	void tick;
	const offsetText = `GMT${formatOffset(getOffsetMinutes(record.id))}`;
	const localTime = new Intl.DateTimeFormat("en-US", {
		timeZone: record.id,
		hour: "numeric",
		minute: "2-digit",
		hour12: true,
	}).format(new Date());

	return (
		<button
			type='button'
			onClick={onPick}
			className='w-full text-left px-4 py-2 flex items-center gap-2 hover:bg-white/5 native-button'
		>
			<span className='text-base leading-none'>
				{getCountryFlag(record.countryCode || record.country)}
			</span>
			<span className='flex-1 min-w-0 font-medium text-sm text-white truncate'>
				{record.city}
				<span className='text-xs text-white/40 font-normal'>
					{" "}
					· {record.country}
				</span>
			</span>
			<span className='flex items-center gap-2 shrink-0 text-xs text-white/50'>
				<span>{offsetText}</span>
				<span className='font-mono text-white/80'>{localTime}</span>
			</span>
		</button>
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
				className='bg-sky-400/25 text-sky-100 rounded px-0.5'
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
