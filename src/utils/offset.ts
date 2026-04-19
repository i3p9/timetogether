export function getOffsetMinutes(
	timezone: string,
	date: Date = new Date()
): number {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: timezone,
		timeZoneName: "shortOffset",
	}).formatToParts(date);
	const tzPart = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
	const match = tzPart.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
	if (!match) return 0;
	const [, sign, h, m = "0"] = match;
	const mins = parseInt(h, 10) * 60 + parseInt(m, 10);
	return sign === "+" ? mins : -mins;
}

export function getRelativeOffsetMinutes(
	timezone: string,
	date: Date = new Date()
): number {
	const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
	return getOffsetMinutes(timezone, date) - getOffsetMinutes(userTz, date);
}

export function formatOffset(mins: number): string {
	const sign = mins >= 0 ? "+" : "-";
	const abs = Math.abs(mins);
	const h = Math.floor(abs / 60);
	const m = abs % 60;
	return m === 0
		? `${sign}${h}`
		: `${sign}${h}:${m.toString().padStart(2, "0")}`;
}
