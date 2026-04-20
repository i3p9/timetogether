export interface TimezoneRecord {
	id: string;
	canonicalId: string;
	city: string;
	country: string;
	countryCode: string;
	lat: number;
	lon: number;
	alternativeName: string;
	mainCities: string[];
	displayName: string;
	rawOffsetInMinutes: number;
}

export interface CityRecord {
	name: string;
	ascii: string;
	country: string;
	countryCode: string;
	lat: number;
	lon: number;
	pop: number;
	timezone: string;
	province: string;
}
