import type { CityRecord } from "./types";

export type { CityRecord };

interface RawCity {
	city: string;
	city_ascii: string;
	lat: number;
	lng: number;
	pop: number;
	country: string;
	iso2: string;
	iso3: string;
	province: string;
	timezone: string;
}

let citiesPromise: Promise<readonly CityRecord[]> | null = null;

export function loadCities(): Promise<readonly CityRecord[]> {
	if (!citiesPromise) {
		citiesPromise = import("city-timezones/data/cityMap.json").then((mod) => {
			const raw = (mod.default ?? mod) as RawCity[];
			return raw.map(
				(c): CityRecord => ({
					name: c.city,
					ascii: c.city_ascii,
					country: c.country,
					countryCode: c.iso2,
					lat: c.lat,
					lon: c.lng,
					pop: c.pop,
					timezone: c.timezone,
					province: c.province,
				})
			);
		});
	}
	return citiesPromise;
}
