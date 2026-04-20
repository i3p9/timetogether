// Simple localStorage utility for TimeTogether
import { DEFAULT_SETTINGS, type Friend, type Settings } from "./types";

const RECENTS_CAP = 5;

class TimeTogetherStorage {
	private friendsKey = "time-together-friends";
	private settingsKey = "time-together-settings";
	private recentsKey = "time-together-recent-timezones";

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
			if (saved) {
				const parsed = JSON.parse(saved) as Array<
					Omit<Friend, "addedAt" | "order"> & {
						addedAt: string;
						order?: number;
					}
				>;
				const hydrated = parsed.map((f) => ({
					...f,
					addedAt: new Date(f.addedAt),
					timezoneDisplay: f.timezoneDisplay || f.timezone.replace("_", " "),
					order: f.order,
				}));
				// Backfill `order` for legacy payloads — alphabetical so the first
				// load matches v1 behavior, then user drag takes over.
				if (hydrated.some((f) => typeof f.order !== "number")) {
					const sorted = [...hydrated].sort((a, b) =>
						a.name.localeCompare(b.name)
					);
					sorted.forEach((f, i) => (f.order = i));
				}
				return hydrated as Friend[];
			}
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
			if (saved) {
				return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
			}
		} catch (error) {
			console.error("Failed to load settings from localStorage:", error);
		}
		return { ...DEFAULT_SETTINGS };
	}

	loadRecentTimezones(): string[] {
		try {
			const saved = localStorage.getItem(this.recentsKey);
			if (saved) {
				const parsed = JSON.parse(saved);
				if (Array.isArray(parsed))
					return parsed.filter((x): x is string => typeof x === "string");
			}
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
