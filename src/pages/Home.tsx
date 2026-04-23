import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { storage } from "../storage";
import { getTimezoneRecord } from "../data/timezones";
import type { TimezoneRecord } from "../data/types";
import type { Friend, Settings } from "../types";
import { GlobeHero } from "../components/GlobeHero";
import { FriendsList } from "../components/FriendsList";
import { FriendModal } from "../components/FriendModal";
import { InstallPrompt } from "../components/InstallPrompt";

interface HomePageProps {
	settings: Settings;
}

const MINUTE_MS = 60_000;

// iOS Safari doesn't expose `crypto.randomUUID` in insecure contexts (e.g. the
// Vite dev server reached over LAN HTTP). `getRandomValues` is available there,
// so fall back to an RFC4122 v4 constructed from 16 random bytes.
function generateId(): string {
	if (
		typeof crypto !== "undefined" &&
		typeof crypto.randomUUID === "function"
	) {
		return crypto.randomUUID();
	}
	const bytes = new Uint8Array(16);
	if (typeof crypto !== "undefined" && crypto.getRandomValues) {
		crypto.getRandomValues(bytes);
	} else {
		for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
	}
	bytes[6] = (bytes[6] & 0x0f) | 0x40;
	bytes[8] = (bytes[8] & 0x3f) | 0x80;
	const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
	return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

export function HomePage({ settings }: HomePageProps) {
	const navigate = useNavigate();
	const [currentTime, setCurrentTime] = useState(() => new Date());
	const [friends, setFriends] = useState<Friend[]>(() => storage.loadFriends());
	const [showModal, setShowModal] = useState(false);
	const [editingFriend, setEditingFriend] = useState<Friend | null>(null);
	const [friendName, setFriendName] = useState("");
	const [selectedTimezone, setSelectedTimezone] =
		useState<TimezoneRecord | null>(null);
	const [timezoneSearch, setTimezoneSearch] = useState("");
	const [customLocation, setCustomLocation] = useState("");
	const [showTimezoneDropdown, setShowTimezoneDropdown] = useState(false);
	const [previewOffsetMinutes, setPreviewOffsetMinutes] = useState(0);
	const [scrubExpanded, setScrubExpanded] = useState(false);
	const hasLoadedFriendsRef = useRef(false);

	// When the scrubber is active, every card + the corner clock should show the
	// preview time. The globe's sun direction stays on real `Date.now()` inside
	// the cobe tick loop (intentionally — the globe represents "now on Earth").
	const displayTime =
		previewOffsetMinutes === 0
			? currentTime
			: new Date(currentTime.getTime() + previewOffsetMinutes * 60_000);

	// Save friends to storage whenever friends change, but skip the first render
	// because `useState(() => storage.loadFriends())` already hydrated from disk.
	useEffect(() => {
		if (!hasLoadedFriendsRef.current) {
			hasLoadedFriendsRef.current = true;
			return;
		}
		storage.saveFriends(friends);
	}, [friends]);

	// Nothing in the UI shows seconds, so re-render on minute boundaries instead
	// of forcing the whole tree to update every second.
	useEffect(() => {
		let timeoutId: number | null = null;
		let intervalId: number | null = null;

		const syncToMinuteBoundary = () => {
			setCurrentTime(new Date());
			intervalId = window.setInterval(() => {
				setCurrentTime(new Date());
			}, MINUTE_MS);
		};

		const delay = MINUTE_MS - (Date.now() % MINUTE_MS);
		timeoutId = window.setTimeout(syncToMinuteBoundary, delay);

		return () => {
			if (timeoutId !== null) window.clearTimeout(timeoutId);
			if (intervalId !== null) window.clearInterval(intervalId);
		};
	}, []);

	// Handle viewport height for iOS Safari
	useEffect(() => {
		const setViewportHeight = () => {
			const vh = window.innerHeight * 0.01;
			document.documentElement.style.setProperty("--vh", `${vh}px`);
		};

		setViewportHeight();
		window.addEventListener("resize", setViewportHeight);
		window.addEventListener("orientationchange", setViewportHeight);

		return () => {
			window.removeEventListener("resize", setViewportHeight);
			window.removeEventListener("orientationchange", setViewportHeight);
		};
	}, []);

	const formatTime = (
		date: Date,
		timezone: string,
		is24Hour: boolean = settings.is24HourFormat
	): string[] => {
		const options: Intl.DateTimeFormatOptions = {
			timeZone: timezone,
			hour: "numeric",
			minute: "2-digit",
			hour12: !is24Hour,
		};

		// Break formatted result into parts
		const parts = new Intl.DateTimeFormat("en-US", options).formatToParts(date);

		const time = parts
			.filter((p) => p.type !== "dayPeriod") // keep literals like ":" intact
			.map((p) => p.value)
			.join("")
			.trim();

		const ampm = parts.find((p) => p.type === "dayPeriod")?.value;

		// Return `[time, ampm]` (ampm will be undefined if 24hr)
		return ampm ? [time, ampm] : [time];
	};

	const getUserTimezone = () => {
		return Intl.DateTimeFormat().resolvedOptions().timeZone;
	};

	const getTimeOfDay = (date: Date, timezone: string) => {
		const hour = new Date(
			date.toLocaleString("en-US", { timeZone: timezone })
		).getHours();

		if (hour >= 5 && hour < 8) return ["Early morning", "red"];
		if (hour >= 8 && hour < 12) return ["Morning", "yellow"];
		if (hour >= 12 && hour < 17) return ["Afternoon", "green"];
		if (hour >= 17 && hour < 21) return ["Evening", "amber"];
		if (hour >= 21 || hour < 2) return ["Night", "orange"];
		return ["Late night", "red"];
	};

	const openModal = (friend?: Friend) => {
		if (friend) {
			setEditingFriend(friend);
			setFriendName(friend.name);
			setSelectedTimezone(getTimezoneRecord(friend.timezone) ?? null);
			setTimezoneSearch(friend.timezoneDisplay || "");
			setCustomLocation(friend.customLocation || "");
		} else {
			setEditingFriend(null);
			setFriendName("");
			setSelectedTimezone(null);
			setTimezoneSearch("");
			setCustomLocation("");
		}
		setShowModal(true);
	};

	const closeModal = () => {
		setShowModal(false);
		setEditingFriend(null);
		setFriendName("");
		setSelectedTimezone(null);
		setTimezoneSearch("");
		setCustomLocation("");
		setShowTimezoneDropdown(false);
	};

	const saveFriend = () => {
		if (!friendName.trim() || !selectedTimezone) return;

		if (editingFriend) {
			setFriends(
				friends.map((f) =>
					f.id === editingFriend.id
						? {
								...f,
								name: friendName.trim(),
								timezone: selectedTimezone.id,
								timezoneDisplay: selectedTimezone.displayName,
								customLocation: customLocation.trim() || undefined,
							}
						: f
				)
			);
		} else {
			const maxOrder = friends.reduce((m, f) => Math.max(m, f.order), -1);
			const newFriend: Friend = {
				id: generateId(),
				name: friendName.trim(),
				timezone: selectedTimezone.id,
				timezoneDisplay: selectedTimezone.displayName,
				customLocation: customLocation.trim() || undefined,
				addedAt: new Date(),
				order: maxOrder + 1,
			};
			setFriends([...friends, newFriend]);
		}

		closeModal();
	};

	const deleteFriend = (id: string) => {
		setFriends(friends.filter((f) => f.id !== id));
	};

	// Drag reorder callback — Reorder.Group hands us the new sequence;
	// we re-stamp `order` to match so the next load preserves it.
	const reorderFriends = (next: Friend[]) => {
		setFriends(next.map((f, i) => ({ ...f, order: i })));
	};

	const handleSettingsToggle = () => {
		navigate("/settings");
	};

	const focusFriend = (friendId: string) => {
		const el = document.querySelector<HTMLElement>(
			`[data-friend-id="${friendId}"]`
		);
		if (!el) return;
		el.scrollIntoView({ behavior: "smooth", block: "nearest" });
		el.classList.add("friend-card-focus");
		window.setTimeout(() => el.classList.remove("friend-card-focus"), 1200);
	};

	return (
		<div className='h-[100svh] md:h-[100dvh] flex flex-col font-system bg-gray-50 overflow-hidden safe-area-top safe-area-bottom'>
			<GlobeHero
				friends={friends}
				currentTime={displayTime}
				globeFrameRate={settings.globeFrameRate}
				formatTime={formatTime}
				getUserTimezone={getUserTimezone}
				onSettingsToggle={handleSettingsToggle}
				onMarkerTap={focusFriend}
				onAddFriend={() => openModal()}
				scrubOffsetMinutes={previewOffsetMinutes}
				scrubExpanded={scrubExpanded}
				onScrubChange={setPreviewOffsetMinutes}
				onScrubExpand={() => setScrubExpanded(true)}
				onScrubCollapse={() => {
					setScrubExpanded(false);
					setPreviewOffsetMinutes(0);
				}}
			/>

			<FriendsList
				friends={friends}
				currentTime={displayTime}
				formatTime={formatTime}
				getTimeOfDay={getTimeOfDay}
				skyGradient={settings.skyGradient}
				showDayStrip={settings.showDayStrip || scrubExpanded}
				onEditFriend={openModal}
				onDeleteFriend={deleteFriend}
				onAddFriend={() => openModal()}
				onReorderFriends={reorderFriends}
			/>

			<FriendModal
				showModal={showModal}
				editingFriend={editingFriend}
				friendName={friendName}
				setFriendName={setFriendName}
				selectedTimezone={selectedTimezone}
				setSelectedTimezone={setSelectedTimezone}
				timezoneSearch={timezoneSearch}
				setTimezoneSearch={setTimezoneSearch}
				customLocation={customLocation}
				setCustomLocation={setCustomLocation}
				showTimezoneDropdown={showTimezoneDropdown}
				setShowTimezoneDropdown={setShowTimezoneDropdown}
				onSave={saveFriend}
				onClose={closeModal}
			/>

			<InstallPrompt />
		</div>
	);
}
