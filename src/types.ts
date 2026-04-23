export interface Friend {
	id: string;
	name: string;
	timezone: string;
	timezoneDisplay: string;
	customLocation?: string;
	addedAt: Date;
	order: number;
}

export type GlobeFrameRate = 30 | 60 | "max";

export interface Settings {
	is24HourFormat: boolean;
	skyGradient: boolean;
	showDayStrip: boolean;
	globeFrameRate: GlobeFrameRate;
}

export const DEFAULT_SETTINGS: Settings = {
	is24HourFormat: false,
	skyGradient: true,
	showDayStrip: false,
	globeFrameRate: 30,
};

export interface TimezoneData {
	id: string;
	city: string;
	region: string;
	country: string;
	searchTerms: string[];
	displayName: string;
}
