export interface Friend {
	id: string;
	name: string;
	timezone: string;
	timezoneDisplay: string;
	customLocation?: string;
	addedAt: Date;
	order: number;
}

export interface Settings {
	is24HourFormat: boolean;
	skyGradient: boolean;
	showDayStrip: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
	is24HourFormat: false,
	skyGradient: true,
	showDayStrip: false,
};

export interface TimezoneData {
	id: string;
	city: string;
	region: string;
	country: string;
	searchTerms: string[];
	displayName: string;
}
