import { describe, expect, it } from "vitest";
import { createSearch } from "./index";

describe("createSearch", () => {
	it("returns the expected IANA id for each regression query", async () => {
		const engine = await createSearch();

		const cases: Array<[query: string, expectedIana: string]> = [
			["Dhaka", "Asia/Dhaka"],
			["Reykjavik", "Atlantic/Reykjavik"],
			["Ushuaia", "America/Argentina/Ushuaia"],
			["Male", "Indian/Maldives"],
			["Apia", "Pacific/Apia"],
			["St John's", "America/St_Johns"],
		];

		for (const [query, expectedIana] of cases) {
			const results = engine.query(query);
			expect(
				results[0]?.record.id,
				`query "${query}" should top-rank ${expectedIana} (got ${results[0]?.record.id})`
			).toBe(expectedIana);
		}
	});

	it("folds diacritics — 'sao paulo' finds São Paulo", async () => {
		const engine = await createSearch();
		const results = engine.query("sao paulo");
		expect(results[0]?.record.id).toBe("America/Sao_Paulo");
	});

	it("tolerates single-char typos", async () => {
		const engine = await createSearch();
		const results = engine.query("Dhakka");
		expect(results.some((r) => r.record.id === "Asia/Dhaka")).toBe(true);
	});

	it("caches: repeated calls return the same engine instance", async () => {
		const a = await createSearch();
		const b = await createSearch();
		expect(a).toBe(b);
	});

	it("city-level matches resolve back to timezone (Chittagong → Asia/Dhaka)", async () => {
		const engine = await createSearch();
		const results = engine.query("Chittagong");
		expect(results[0]?.record.id).toBe("Asia/Dhaka");
		expect(results[0]?.label).toMatch(/chittagong/i);
	});

	it("dedupes results by IANA id", async () => {
		const engine = await createSearch();
		const results = engine.query("Bangladesh");
		const ids = results.map((r) => r.record.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it("returns [] for a nonsense query", async () => {
		const engine = await createSearch();
		const results = engine.query("xyzzy-not-a-place-qqqq");
		expect(results).toEqual([]);
	});

	it("respects the limit argument", async () => {
		const engine = await createSearch();
		const results = engine.query("a", 5);
		expect(results.length).toBeLessThanOrEqual(5);
	});

	it("returns highlight ranges clipped to the label", async () => {
		const engine = await createSearch();
		const results = engine.query("Dhaka");
		const top = results[0];
		expect(top).toBeDefined();
		expect(top.ranges.length).toBeGreaterThan(0);
		for (let i = 0; i < top.ranges.length; i += 2) {
			const start = top.ranges[i];
			const end = top.ranges[i + 1];
			expect(start).toBeGreaterThanOrEqual(0);
			expect(end).toBeLessThanOrEqual(top.label.length);
			expect(start).toBeLessThan(end);
		}
	});
});
