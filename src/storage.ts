// Simple localStorage utility for TimeTogether
import {
	DEFAULT_SETTINGS,
	type Friend,
	type GlobeFrameRate,
	type Settings,
} from "./types";

const RECENTS_CAP = 5;
const FRIENDS_KEY = "time-together-friends";
const SETTINGS_KEY = "time-together-settings";
const RECENTS_KEY = "time-together-recent-timezones";

type StoredFriend = Partial<
	Omit<Friend, "addedAt" | "customLocation"> & {
		addedAt: string | Date;
		customLocation: string;
	}
>;

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
	return typeof value === "number" && Number.isFinite(value);
}

function fallbackTimezoneDisplay(timezone: string): string {
	return timezone.split("_").join(" ");
}

function normalizeFriend(value: unknown): Friend | null {
	if (!isRecord(value)) return null;

	const id = typeof value.id === "string" ? value.id.trim() : "";
	const name = typeof value.name === "string" ? value.name.trim() : "";
	const timezone =
		typeof value.timezone === "string" ? value.timezone.trim() : "";

	if (!id || !name || !timezone) return null;

	const addedAtInput = value.addedAt;
	const addedAt =
		typeof addedAtInput === "string" || addedAtInput instanceof Date
			? new Date(addedAtInput)
			: new Date(0);

	const timezoneDisplay =
		typeof value.timezoneDisplay === "string" && value.timezoneDisplay.trim()
			? value.timezoneDisplay.trim()
			: fallbackTimezoneDisplay(timezone);

	const customLocation =
		typeof value.customLocation === "string" && value.customLocation.trim()
			? value.customLocation.trim()
			: undefined;

	return {
		id,
		name,
		timezone,
		timezoneDisplay,
		customLocation,
		addedAt: Number.isNaN(addedAt.getTime()) ? new Date(0) : addedAt,
		order: isFiniteNumber(value.order) ? value.order : -1,
	};
}

function normalizeFriends(value: unknown): Friend[] {
	if (!Array.isArray(value)) return [];

	const hydrated = value
		.map((entry) => normalizeFriend(entry))
		.filter((friend): friend is Friend => friend !== null);

	const needsOrderBackfill = hydrated.some((friend) => friend.order < 0);
	if (!needsOrderBackfill) return hydrated;

	const sorted = [...hydrated].sort((a, b) => a.name.localeCompare(b.name));
	return sorted.map((friend, index) => ({ ...friend, order: index }));
}

function normalizeSettings(value: unknown): Settings {
	if (!isRecord(value)) return { ...DEFAULT_SETTINGS };

	const globeFrameRate: GlobeFrameRate =
		value.globeFrameRate === 60 || value.globeFrameRate === "max"
			? value.globeFrameRate
			: DEFAULT_SETTINGS.globeFrameRate;

	return {
		is24HourFormat:
			typeof value.is24HourFormat === "boolean"
				? value.is24HourFormat
				: DEFAULT_SETTINGS.is24HourFormat,
		skyGradient:
			typeof value.skyGradient === "boolean"
				? value.skyGradient
				: DEFAULT_SETTINGS.skyGradient,
		showDayStrip:
			typeof value.showDayStrip === "boolean"
				? value.showDayStrip
				: DEFAULT_SETTINGS.showDayStrip,
		globeFrameRate,
	};
}

function normalizeRecents(value: unknown): string[] {
	if (!Array.isArray(value)) return [];

	return [
		...new Set(
			value.filter((entry): entry is string => typeof entry === "string")
		),
	].slice(0, RECENTS_CAP);
}

class TimeTogetherStorage {
	private friendsKey = FRIENDS_KEY;
	private settingsKey = SETTINGS_KEY;
	private recentsKey = RECENTS_KEY;

	saveFriends(friends: Friend[]): void {
		try {
			localStorage.setItem(this.friendsKey, JSON.stringify(friends));
		} catch (error) {
			console.error("Failed to save friends to localStorage:", error);
		}
	}

	loadFriends(): Friend[] {
		try {
			const saved = localStorage.getItem(this.friendsKey);
			if (!saved) return [];

			const normalized = normalizeFriends(JSON.parse(saved) as StoredFriend[]);
			const migrated = JSON.stringify(normalized);
			if (saved !== migrated) {
				localStorage.setItem(this.friendsKey, migrated);
			}
			return normalized;
		} catch (error) {
			console.error("Failed to load friends from localStorage:", error);
		}
		return [];
	}

	saveSettings(settings: Settings): void {
		try {
			localStorage.setItem(this.settingsKey, JSON.stringify(settings));
		} catch (error) {
			console.error("Failed to save settings to localStorage:", error);
		}
	}

	loadSettings(): Settings {
		try {
			const saved = localStorage.getItem(this.settingsKey);
			if (!saved) return { ...DEFAULT_SETTINGS };

			const normalized = normalizeSettings(JSON.parse(saved));
			const migrated = JSON.stringify(normalized);
			if (saved !== migrated) {
				localStorage.setItem(this.settingsKey, migrated);
			}
			return normalized;
		} catch (error) {
			console.error("Failed to load settings from localStorage:", error);
		}
		return { ...DEFAULT_SETTINGS };
	}

	loadRecentTimezones(): string[] {
		try {
			const saved = localStorage.getItem(this.recentsKey);
			if (!saved) return [];

			const normalized = normalizeRecents(JSON.parse(saved));
			const migrated = JSON.stringify(normalized);
			if (saved !== migrated) {
				localStorage.setItem(this.recentsKey, migrated);
			}
			return normalized;
		} catch (error) {
			console.error("Failed to load recents from localStorage:", error);
		}
		return [];
	}

	pushRecentTimezone(id: string): void {
		try {
			const existing = this.loadRecentTimezones().filter((x) => x !== id);
			const next = [id, ...existing].slice(0, RECENTS_CAP);
			localStorage.setItem(this.recentsKey, JSON.stringify(next));
		} catch (error) {
			console.error("Failed to save recent timezone:", error);
		}
	}

	clearAll(): void {
		try {
			localStorage.removeItem(this.friendsKey);
			localStorage.removeItem(this.settingsKey);
			localStorage.removeItem(this.recentsKey);
		} catch (error) {
			console.error("Failed to clear localStorage:", error);
		}
	}
}

export const storage = new TimeTogetherStorage();
