// Generates src/data/timezone-records.generated.ts from @vvo/tzdb + city-timezones.
// Emits one record per IANA id (including group aliases), so each id resolves to
// its own city/country/lat/lon — NOT collapsed to the canonical zone's location.
// Run manually: `node scripts/build-tz-data.mjs`. Commit the output.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { rawTimeZones } from "@vvo/tzdb";
import cityMap from "city-timezones/data/cityMap.json" with { type: "json" };

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = join(
	__dirname,
	"..",
	"src",
	"data",
	"timezone-records.generated.ts"
);

// Index cities by timezone for O(1) per-zone coord lookup.
const citiesByTz = new Map();
for (const c of cityMap) {
	let arr = citiesByTz.get(c.timezone);
	if (!arr) {
		arr = [];
		citiesByTz.set(c.timezone, arr);
	}
	arr.push(c);
}

// Hand-picked coords for IANA ids with no city in city-timezones (usually small
// territories, legacy zone names, uninhabited bases). Country is derived from
// the canonical @vvo/tzdb zone; lat/lon and city are filled in here.
const FALLBACK = {
	// Africa
	"Africa/Bissau": {
		city: "Bissau",
		country: "Guinea-Bissau",
		cc: "GW",
		lat: 11.8636,
		lon: -15.5977,
	},
	"Africa/Djibouti": {
		city: "Djibouti",
		country: "Djibouti",
		cc: "DJ",
		lat: 11.5886,
		lon: 43.1458,
	},
	"Africa/El_Aaiun": {
		city: "El Aaiun",
		country: "Western Sahara",
		cc: "EH",
		lat: 27.1536,
		lon: -13.2033,
	},
	"Africa/Juba": {
		city: "Juba",
		country: "South Sudan",
		cc: "SS",
		lat: 4.8594,
		lon: 31.5713,
	},
	"Africa/Malabo": {
		city: "Malabo",
		country: "Equatorial Guinea",
		cc: "GQ",
		lat: 3.7523,
		lon: 8.7741,
	},
	"Africa/Mbabane": {
		city: "Mbabane",
		country: "Eswatini",
		cc: "SZ",
		lat: -26.3054,
		lon: 31.1367,
	},
	"Africa/Ndjamena": {
		city: "N'Djamena",
		country: "Chad",
		cc: "TD",
		lat: 12.1348,
		lon: 15.0557,
	},
	"Africa/Sao_Tome": {
		city: "São Tomé",
		country: "São Tomé and Príncipe",
		cc: "ST",
		lat: 0.3302,
		lon: 6.7333,
	},
	"Africa/Timbuktu": {
		city: "Timbuktu",
		country: "Mali",
		cc: "ML",
		lat: 16.7666,
		lon: -3.0026,
	},
	// Atlantic
	"Atlantic/Azores": {
		city: "Ponta Delgada",
		country: "Portugal",
		cc: "PT",
		lat: 37.7394,
		lon: -25.6681,
	},
	"Atlantic/Bermuda": {
		city: "Hamilton",
		country: "Bermuda",
		cc: "BM",
		lat: 32.2949,
		lon: -64.7834,
	},
	"Atlantic/Canary": {
		city: "Las Palmas",
		country: "Spain",
		cc: "ES",
		lat: 28.1248,
		lon: -15.43,
	},
	"Atlantic/Cape_Verde": {
		city: "Praia",
		country: "Cape Verde",
		cc: "CV",
		lat: 14.9177,
		lon: -23.5092,
	},
	"Atlantic/Faroe": {
		city: "Tórshavn",
		country: "Faroe Islands",
		cc: "FO",
		lat: 62.0079,
		lon: -6.7906,
	},
	"Atlantic/Madeira": {
		city: "Funchal",
		country: "Portugal",
		cc: "PT",
		lat: 32.6669,
		lon: -16.9241,
	},
	"Atlantic/Reykjavik": {
		city: "Reykjavík",
		country: "Iceland",
		cc: "IS",
		lat: 64.1466,
		lon: -21.9426,
	},
	"Atlantic/South_Georgia": {
		city: "Grytviken",
		country: "South Georgia",
		cc: "GS",
		lat: -54.2806,
		lon: -36.5083,
	},
	"Atlantic/St_Helena": {
		city: "Jamestown",
		country: "Saint Helena",
		cc: "SH",
		lat: -15.9656,
		lon: -5.7082,
	},
	"Atlantic/Stanley": {
		city: "Stanley",
		country: "Falkland Islands",
		cc: "FK",
		lat: -51.6938,
		lon: -57.8569,
	},
	// Legacy UK aliases
	Iceland: {
		city: "Reykjavík",
		country: "Iceland",
		cc: "IS",
		lat: 64.1466,
		lon: -21.9426,
	},
	// Americas
	"America/Argentina/Salta": {
		city: "Salta",
		country: "Argentina",
		cc: "AR",
		lat: -24.7859,
		lon: -65.4117,
	},
	"America/Asuncion": {
		city: "Asunción",
		country: "Paraguay",
		cc: "PY",
		lat: -25.2637,
		lon: -57.5759,
	},
	"America/Atikokan": {
		city: "Atikokan",
		country: "Canada",
		cc: "CA",
		lat: 48.7555,
		lon: -91.6211,
	},
	"America/Belize": {
		city: "Belize City",
		country: "Belize",
		cc: "BZ",
		lat: 17.4995,
		lon: -88.1976,
	},
	"America/Blanc-Sablon": {
		city: "Blanc-Sablon",
		country: "Canada",
		cc: "CA",
		lat: 51.4244,
		lon: -57.1322,
	},
	"America/Cayenne": {
		city: "Cayenne",
		country: "French Guiana",
		cc: "GF",
		lat: 4.9371,
		lon: -52.3256,
	},
	"America/Ciudad_Juarez": {
		city: "Ciudad Juárez",
		country: "Mexico",
		cc: "MX",
		lat: 31.6904,
		lon: -106.4245,
	},
	"America/Coral_Harbour": {
		city: "Coral Harbour",
		country: "Canada",
		cc: "CA",
		lat: 64.1398,
		lon: -83.1736,
	},
	"America/Creston": {
		city: "Creston",
		country: "Canada",
		cc: "CA",
		lat: 49.0956,
		lon: -116.5137,
	},
	"America/Danmarkshavn": {
		city: "Danmarkshavn",
		country: "Greenland",
		cc: "GL",
		lat: 76.7667,
		lon: -18.6667,
	},
	"America/Fort_Nelson": {
		city: "Fort Nelson",
		country: "Canada",
		cc: "CA",
		lat: 58.8053,
		lon: -122.6972,
	},
	"America/Godthab": {
		city: "Nuuk",
		country: "Greenland",
		cc: "GL",
		lat: 64.1814,
		lon: -51.6941,
	},
	"America/Nuuk": {
		city: "Nuuk",
		country: "Greenland",
		cc: "GL",
		lat: 64.1814,
		lon: -51.6941,
	},
	"America/Scoresbysund": {
		city: "Ittoqqortoormiit",
		country: "Greenland",
		cc: "GL",
		lat: 70.4833,
		lon: -21.9633,
	},
	"America/Coyhaique": {
		city: "Coyhaique",
		country: "Chile",
		cc: "CL",
		lat: -45.5752,
		lon: -72.0662,
	},
	"America/Grand_Turk": {
		city: "Cockburn Town",
		country: "Turks and Caicos",
		cc: "TC",
		lat: 21.4664,
		lon: -71.1379,
	},
	"America/Guyana": {
		city: "Georgetown",
		country: "Guyana",
		cc: "GY",
		lat: 6.8013,
		lon: -58.1551,
	},
	"America/Inuvik": {
		city: "Inuvik",
		country: "Canada",
		cc: "CA",
		lat: 68.3607,
		lon: -133.7229,
	},
	"America/Kralendijk": {
		city: "Kralendijk",
		country: "Caribbean Netherlands",
		cc: "BQ",
		lat: 12.15,
		lon: -68.2667,
	},
	"America/Lower_Princes": {
		city: "Philipsburg",
		country: "Sint Maarten",
		cc: "SX",
		lat: 18.0526,
		lon: -63.0471,
	},
	"America/Marigot": {
		city: "Marigot",
		country: "Saint Martin",
		cc: "MF",
		lat: 18.0689,
		lon: -63.0825,
	},
	"America/Metlakatla": {
		city: "Metlakatla",
		country: "United States",
		cc: "US",
		lat: 55.1295,
		lon: -131.5726,
	},
	"America/Miquelon": {
		city: "Miquelon",
		country: "Saint Pierre and Miquelon",
		cc: "PM",
		lat: 47.0975,
		lon: -56.3816,
	},
	"America/Anguilla": {
		city: "The Valley",
		country: "Anguilla",
		cc: "AI",
		lat: 18.2206,
		lon: -63.0686,
	},
	"America/Montserrat": {
		city: "Plymouth",
		country: "Montserrat",
		cc: "MS",
		lat: 16.7425,
		lon: -62.1874,
	},
	"America/Nipigon": {
		city: "Nipigon",
		country: "Canada",
		cc: "CA",
		lat: 49.0127,
		lon: -88.2606,
	},
	"America/Nome": {
		city: "Nome",
		country: "United States",
		cc: "US",
		lat: 64.5011,
		lon: -165.4064,
	},
	"America/Noronha": {
		city: "Fernando de Noronha",
		country: "Brazil",
		cc: "BR",
		lat: -3.8545,
		lon: -32.4235,
	},
	"America/Paramaribo": {
		city: "Paramaribo",
		country: "Suriname",
		cc: "SR",
		lat: 5.8663,
		lon: -55.1668,
	},
	"America/Port-au-Prince": {
		city: "Port-au-Prince",
		country: "Haiti",
		cc: "HT",
		lat: 18.5944,
		lon: -72.3074,
	},
	"America/Punta_Arenas": {
		city: "Punta Arenas",
		country: "Chile",
		cc: "CL",
		lat: -53.1638,
		lon: -70.9171,
	},
	"America/Rankin_Inlet": {
		city: "Rankin Inlet",
		country: "Canada",
		cc: "CA",
		lat: 62.8084,
		lon: -92.0853,
	},
	"America/Resolute": {
		city: "Resolute",
		country: "Canada",
		cc: "CA",
		lat: 74.6973,
		lon: -94.8297,
	},
	"America/Sitka": {
		city: "Sitka",
		country: "United States",
		cc: "US",
		lat: 57.0531,
		lon: -135.33,
	},
	"America/St_Barthelemy": {
		city: "Gustavia",
		country: "Saint Barthélemy",
		cc: "BL",
		lat: 17.9008,
		lon: -62.8327,
	},
	"America/Thunder_Bay": {
		city: "Thunder Bay",
		country: "Canada",
		cc: "CA",
		lat: 48.3809,
		lon: -89.2477,
	},
	"America/Tortola": {
		city: "Road Town",
		country: "British Virgin Islands",
		cc: "VG",
		lat: 18.4207,
		lon: -64.6399,
	},
	"America/Yakutat": {
		city: "Yakutat",
		country: "United States",
		cc: "US",
		lat: 59.5469,
		lon: -139.7272,
	},
	// Antarctica
	"Antarctica/Casey": {
		city: "Casey Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -66.2818,
		lon: 110.5276,
	},
	"Antarctica/Davis": {
		city: "Davis Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -68.5764,
		lon: 77.9689,
	},
	"Antarctica/DumontDUrville": {
		city: "Dumont d'Urville Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -66.6633,
		lon: 140.0,
	},
	"Antarctica/Macquarie": {
		city: "Macquarie Island",
		country: "Australia",
		cc: "AU",
		lat: -54.6208,
		lon: 158.8556,
	},
	"Antarctica/Mawson": {
		city: "Mawson Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -67.6027,
		lon: 62.8738,
	},
	"Antarctica/McMurdo": {
		city: "McMurdo Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -77.8419,
		lon: 166.6863,
	},
	"Antarctica/Palmer": {
		city: "Palmer Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -64.7742,
		lon: -64.0547,
	},
	"Antarctica/Rothera": {
		city: "Rothera Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -67.5683,
		lon: -68.1281,
	},
	"Antarctica/Syowa": {
		city: "Syowa Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -69.0033,
		lon: 39.59,
	},
	"Antarctica/Troll": {
		city: "Troll Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -72.0117,
		lon: 2.535,
	},
	"Antarctica/Vostok": {
		city: "Vostok Station",
		country: "Antarctica",
		cc: "AQ",
		lat: -78.4645,
		lon: 106.8339,
	},
	// Asia
	"Asia/Aqtobe": {
		city: "Aktobe",
		country: "Kazakhstan",
		cc: "KZ",
		lat: 50.2839,
		lon: 57.167,
	},
	"Asia/Atyrau": {
		city: "Atyrau",
		country: "Kazakhstan",
		cc: "KZ",
		lat: 47.0945,
		lon: 51.9238,
	},
	"Asia/Barnaul": {
		city: "Barnaul",
		country: "Russia",
		cc: "RU",
		lat: 53.3481,
		lon: 83.7798,
	},
	"Asia/Chita": {
		city: "Chita",
		country: "Russia",
		cc: "RU",
		lat: 52.0317,
		lon: 113.501,
	},
	"Asia/Hebron": {
		city: "Hebron",
		country: "Palestine",
		cc: "PS",
		lat: 31.5326,
		lon: 35.0998,
	},
	"Asia/Khandyga": {
		city: "Khandyga",
		country: "Russia",
		cc: "RU",
		lat: 62.6566,
		lon: 135.5582,
	},
	"Asia/Magadan": {
		city: "Magadan",
		country: "Russia",
		cc: "RU",
		lat: 59.5684,
		lon: 150.808,
	},
	"Asia/Nicosia": {
		city: "Nicosia",
		country: "Cyprus",
		cc: "CY",
		lat: 35.1856,
		lon: 33.3823,
	},
	"Asia/Oral": {
		city: "Oral",
		country: "Kazakhstan",
		cc: "KZ",
		lat: 51.2333,
		lon: 51.3667,
	},
	"Asia/Qostanay": {
		city: "Kostanay",
		country: "Kazakhstan",
		cc: "KZ",
		lat: 53.2141,
		lon: 63.6246,
	},
	"Asia/Qyzylorda": {
		city: "Kyzylorda",
		country: "Kazakhstan",
		cc: "KZ",
		lat: 44.8479,
		lon: 65.4824,
	},
	"Asia/Srednekolymsk": {
		city: "Srednekolymsk",
		country: "Russia",
		cc: "RU",
		lat: 67.4604,
		lon: 153.7085,
	},
	"Asia/Tomsk": {
		city: "Tomsk",
		country: "Russia",
		cc: "RU",
		lat: 56.4846,
		lon: 84.9476,
	},
	"Asia/Ust-Nera": {
		city: "Ust-Nera",
		country: "Russia",
		cc: "RU",
		lat: 64.5667,
		lon: 143.2,
	},
	"Asia/Yakutsk": {
		city: "Yakutsk",
		country: "Russia",
		cc: "RU",
		lat: 62.0355,
		lon: 129.6755,
	},
	"Asia/Yekaterinburg": {
		city: "Yekaterinburg",
		country: "Russia",
		cc: "RU",
		lat: 56.8389,
		lon: 60.6057,
	},
	// Australia / Pacific
	"Australia/Eucla": {
		city: "Eucla",
		country: "Australia",
		cc: "AU",
		lat: -31.7167,
		lon: 128.8833,
	},
	"Australia/Lord_Howe": {
		city: "Lord Howe Island",
		country: "Australia",
		cc: "AU",
		lat: -31.5533,
		lon: 159.0822,
	},
	"Pacific/Bougainville": {
		city: "Buka",
		country: "Papua New Guinea",
		cc: "PG",
		lat: -6.2297,
		lon: 155.5986,
	},
	"Pacific/Chatham": {
		city: "Waitangi",
		country: "New Zealand",
		cc: "NZ",
		lat: -43.9539,
		lon: -176.5631,
	},
	"Pacific/Chuuk": {
		city: "Chuuk",
		country: "Micronesia",
		cc: "FM",
		lat: 7.4467,
		lon: 151.8422,
	},
	"Pacific/Easter": {
		city: "Hanga Roa",
		country: "Chile",
		cc: "CL",
		lat: -27.1127,
		lon: -109.3497,
	},
	"Pacific/Enderbury": {
		city: "Enderbury",
		country: "Kiribati",
		cc: "KI",
		lat: -3.1333,
		lon: -171.0833,
	},
	"Pacific/Fakaofo": {
		city: "Fakaofo",
		country: "Tokelau",
		cc: "TK",
		lat: -9.3656,
		lon: -171.2152,
	},
	"Pacific/Funafuti": {
		city: "Funafuti",
		country: "Tuvalu",
		cc: "TV",
		lat: -8.5199,
		lon: 179.1988,
	},
	"Pacific/Galapagos": {
		city: "Puerto Baquerizo Moreno",
		country: "Ecuador",
		cc: "EC",
		lat: -0.7435,
		lon: -90.3139,
	},
	"Pacific/Gambier": {
		city: "Gambier Islands",
		country: "French Polynesia",
		cc: "PF",
		lat: -23.1283,
		lon: -134.9708,
	},
	"Pacific/Kanton": {
		city: "Kanton",
		country: "Kiribati",
		cc: "KI",
		lat: -2.7697,
		lon: -171.7168,
	},
	"Pacific/Kiritimati": {
		city: "Kiritimati",
		country: "Kiribati",
		cc: "KI",
		lat: 1.8721,
		lon: -157.4278,
	},
	"Pacific/Kosrae": {
		city: "Kosrae",
		country: "Micronesia",
		cc: "FM",
		lat: 5.3077,
		lon: 162.9816,
	},
	"Pacific/Kwajalein": {
		city: "Kwajalein",
		country: "Marshall Islands",
		cc: "MH",
		lat: 8.7167,
		lon: 167.7333,
	},
	"Pacific/Majuro": {
		city: "Majuro",
		country: "Marshall Islands",
		cc: "MH",
		lat: 7.1164,
		lon: 171.1858,
	},
	"Pacific/Marquesas": {
		city: "Taiohae",
		country: "French Polynesia",
		cc: "PF",
		lat: -9.7795,
		lon: -139.0537,
	},
	"Pacific/Midway": {
		city: "Midway",
		country: "United States Minor Outlying Islands",
		cc: "UM",
		lat: 28.2068,
		lon: -177.3791,
	},
	"Pacific/Nauru": {
		city: "Yaren",
		country: "Nauru",
		cc: "NR",
		lat: -0.5477,
		lon: 166.9209,
	},
	"Pacific/Niue": {
		city: "Alofi",
		country: "Niue",
		cc: "NU",
		lat: -19.0544,
		lon: -169.8672,
	},
	"Pacific/Norfolk": {
		city: "Kingston",
		country: "Norfolk Island",
		cc: "NF",
		lat: -29.0408,
		lon: 167.9547,
	},
	"Pacific/Noumea": {
		city: "Nouméa",
		country: "New Caledonia",
		cc: "NC",
		lat: -22.2763,
		lon: 166.4572,
	},
	"Pacific/Palau": {
		city: "Ngerulmud",
		country: "Palau",
		cc: "PW",
		lat: 7.5004,
		lon: 134.6242,
	},
	"Pacific/Pitcairn": {
		city: "Adamstown",
		country: "Pitcairn",
		cc: "PN",
		lat: -25.0657,
		lon: -130.1017,
	},
	"Pacific/Pohnpei": {
		city: "Palikir",
		country: "Micronesia",
		cc: "FM",
		lat: 6.9548,
		lon: 158.1594,
	},
	"Pacific/Rarotonga": {
		city: "Avarua",
		country: "Cook Islands",
		cc: "CK",
		lat: -21.2367,
		lon: -159.7777,
	},
	"Pacific/Saipan": {
		city: "Saipan",
		country: "Northern Mariana Islands",
		cc: "MP",
		lat: 15.1778,
		lon: 145.7504,
	},
	"Pacific/Tongatapu": {
		city: "Nukuʻalofa",
		country: "Tonga",
		cc: "TO",
		lat: -21.1394,
		lon: -175.2026,
	},
	"Pacific/Wake": {
		city: "Wake Island",
		country: "United States Minor Outlying Islands",
		cc: "UM",
		lat: 19.2833,
		lon: 166.6167,
	},
	"Pacific/Wallis": {
		city: "Mata-Utu",
		country: "Wallis and Futuna",
		cc: "WF",
		lat: -13.2935,
		lon: -176.2038,
	},
	// Indian
	"Indian/Antananarivo": {
		city: "Antananarivo",
		country: "Madagascar",
		cc: "MG",
		lat: -18.8792,
		lon: 47.5079,
	},
	"Indian/Chagos": {
		city: "Diego Garcia",
		country: "British Indian Ocean Territory",
		cc: "IO",
		lat: -7.3346,
		lon: 72.4068,
	},
	"Indian/Christmas": {
		city: "Flying Fish Cove",
		country: "Christmas Island",
		cc: "CX",
		lat: -10.4475,
		lon: 105.6904,
	},
	"Indian/Cocos": {
		city: "West Island",
		country: "Cocos (Keeling) Islands",
		cc: "CC",
		lat: -12.1642,
		lon: 96.8709,
	},
	"Indian/Comoro": {
		city: "Moroni",
		country: "Comoros",
		cc: "KM",
		lat: -11.7172,
		lon: 43.2473,
	},
	"Indian/Kerguelen": {
		city: "Port-aux-Français",
		country: "French Southern Territories",
		cc: "TF",
		lat: -49.2804,
		lon: 69.3486,
	},
	"Indian/Mahe": {
		city: "Victoria",
		country: "Seychelles",
		cc: "SC",
		lat: -4.6796,
		lon: 55.492,
	},
	"Indian/Maldives": {
		city: "Malé",
		country: "Maldives",
		cc: "MV",
		lat: 4.1755,
		lon: 73.5093,
	},
	"Indian/Mauritius": {
		city: "Port Louis",
		country: "Mauritius",
		cc: "MU",
		lat: -20.1609,
		lon: 57.5012,
	},
	"Indian/Mayotte": {
		city: "Mamoudzou",
		country: "Mayotte",
		cc: "YT",
		lat: -12.8275,
		lon: 45.1662,
	},
	"Indian/Reunion": {
		city: "Saint-Denis",
		country: "Réunion",
		cc: "RE",
		lat: -20.8823,
		lon: 55.4504,
	},
	// Europe
	"Europe/Astrakhan": {
		city: "Astrakhan",
		country: "Russia",
		cc: "RU",
		lat: 46.3497,
		lon: 48.034,
	},
	"Europe/Busingen": {
		city: "Büsingen",
		country: "Germany",
		cc: "DE",
		lat: 47.6958,
		lon: 8.6875,
	},
	"Europe/Guernsey": {
		city: "Saint Peter Port",
		country: "Guernsey",
		cc: "GG",
		lat: 49.4657,
		lon: -2.5853,
	},
	"Europe/Isle_of_Man": {
		city: "Douglas",
		country: "Isle of Man",
		cc: "IM",
		lat: 54.2361,
		lon: -4.5481,
	},
	"Europe/Jersey": {
		city: "Saint Helier",
		country: "Jersey",
		cc: "JE",
		lat: 49.2144,
		lon: -2.1312,
	},
	"Europe/Kirov": {
		city: "Kirov",
		country: "Russia",
		cc: "RU",
		lat: 58.6035,
		lon: 49.668,
	},
	"Europe/Ljubljana": {
		city: "Ljubljana",
		country: "Slovenia",
		cc: "SI",
		lat: 46.0569,
		lon: 14.5058,
	},
	"Europe/Mariehamn": {
		city: "Mariehamn",
		country: "Åland Islands",
		cc: "AX",
		lat: 60.0971,
		lon: 19.9348,
	},
	"Europe/Monaco": {
		city: "Monaco",
		country: "Monaco",
		cc: "MC",
		lat: 43.7384,
		lon: 7.4246,
	},
	"Europe/Podgorica": {
		city: "Podgorica",
		country: "Montenegro",
		cc: "ME",
		lat: 42.4304,
		lon: 19.2594,
	},
	"Europe/Samara": {
		city: "Samara",
		country: "Russia",
		cc: "RU",
		lat: 53.2007,
		lon: 50.15,
	},
	"Europe/San_Marino": {
		city: "San Marino",
		country: "San Marino",
		cc: "SM",
		lat: 43.9424,
		lon: 12.4578,
	},
	"Europe/Sarajevo": {
		city: "Sarajevo",
		country: "Bosnia and Herzegovina",
		cc: "BA",
		lat: 43.8563,
		lon: 18.4131,
	},
	"Europe/Saratov": {
		city: "Saratov",
		country: "Russia",
		cc: "RU",
		lat: 51.5924,
		lon: 46.0348,
	},
	"Europe/Simferopol": {
		city: "Simferopol",
		country: "Ukraine",
		cc: "UA",
		lat: 44.9482,
		lon: 34.1003,
	},
	"Europe/Skopje": {
		city: "Skopje",
		country: "North Macedonia",
		cc: "MK",
		lat: 41.9973,
		lon: 21.4279,
	},
	"Europe/Ulyanovsk": {
		city: "Ulyanovsk",
		country: "Russia",
		cc: "RU",
		lat: 54.3142,
		lon: 48.4031,
	},
	"Europe/Vaduz": {
		city: "Vaduz",
		country: "Liechtenstein",
		cc: "LI",
		lat: 47.141,
		lon: 9.5209,
	},
	"Europe/Vatican": {
		city: "Vatican City",
		country: "Vatican City",
		cc: "VA",
		lat: 41.9029,
		lon: 12.4534,
	},
	"Europe/Volgograd": {
		city: "Volgograd",
		country: "Russia",
		cc: "RU",
		lat: 48.7071,
		lon: 44.517,
	},
	"Europe/Zagreb": {
		city: "Zagreb",
		country: "Croatia",
		cc: "HR",
		lat: 45.815,
		lon: 15.9819,
	},
	"Asia/Yangon": {
		city: "Yangon",
		country: "Myanmar",
		cc: "MM",
		lat: 16.8409,
		lon: 96.1735,
	},
	// Etc
	"Etc/UTC": { city: "UTC", country: "UTC", cc: "", lat: 0, lon: 0 },
};

function cityFromId(id) {
	const last = id.split("/").pop() ?? id;
	return last.replace(/_/g, " ");
}

function pickFromCities(id) {
	const hits = citiesByTz.get(id);
	if (!hits?.length) return null;
	const top = [...hits].sort((a, b) => b.pop - a.pop)[0];
	// city-timezones encodes missing iso2 as the number -99; normalize to "".
	const cc = typeof top.iso2 === "string" ? top.iso2 : "";
	return {
		city: top.city,
		country: top.country,
		cc,
		lat: Number(top.lat.toFixed(4)),
		lon: Number(top.lng.toFixed(4)),
	};
}

// Build canonical-zone picks first so we can fall back to them for legacy
// aliases (e.g. `US/Pacific` → `America/Los_Angeles`, `Eire` → `Europe/Dublin`).
const canonicalPick = new Map();
for (const zone of rawTimeZones) {
	const pick = pickFromCities(zone.name) ?? FALLBACK[zone.name];
	if (!pick) {
		throw new Error(
			`Canonical zone has no coords and no fallback: ${zone.name}`
		);
	}
	canonicalPick.set(zone.name, pick);
}

// Walk every IANA id from every group, emit one record per id.
const seen = new Set();
const records = [];

for (const zone of rawTimeZones) {
	const ids = Array.from(new Set([zone.name, ...zone.group]));
	for (const id of ids) {
		if (seen.has(id)) continue;
		seen.add(id);

		const pick =
			pickFromCities(id) ?? FALLBACK[id] ?? canonicalPick.get(zone.name);
		const derivedCity = pick.city ?? cityFromId(id);
		// For legacy aliases (e.g. `US/Pacific`), keep the canonical city as
		// the display city — the legacy id isn't a place name.
		const isLegacyAlias =
			id !== zone.name && !pickFromCities(id) && !FALLBACK[id];
		const city = isLegacyAlias ? pick.city : derivedCity;
		records.push({
			id,
			canonicalId: zone.name,
			city,
			country: pick.country,
			countryCode: pick.cc,
			lat: Number(pick.lat.toFixed(4)),
			lon: Number(pick.lon.toFixed(4)),
			alternativeName: zone.alternativeName,
			mainCities: zone.mainCities,
			displayName: pick.country ? `${city}, ${pick.country}` : city,
			rawOffsetInMinutes: zone.rawOffsetInMinutes,
		});
	}
}

records.sort((a, b) => a.id.localeCompare(b.id));

const header = `// AUTO-GENERATED by scripts/build-tz-data.mjs — do not edit by hand.
// Source: @vvo/tzdb (MIT) + city-timezones (MIT, GeoNames-derived CC-BY 4.0).
import type { TimezoneRecord } from "./types";

export const TIMEZONE_RECORDS: readonly TimezoneRecord[] = ${JSON.stringify(records, null, "\t")} as const;
`;

writeFileSync(outPath, header);
console.log(`Wrote ${records.length} timezone records to ${outPath}`);
