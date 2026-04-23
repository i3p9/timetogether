// In-memory localStorage polyfill for the test environment. happy-dom ships
// one, but Node 22+'s experimental --localstorage-file flag (which vitest
// auto-enables) overrides it with a broken stub when no path is provided.
const store = new Map<string, string>();

const mock: Storage = {
	get length() {
		return store.size;
	},
	clear: () => store.clear(),
	getItem: (k) => (store.has(k) ? store.get(k)! : null),
	key: (i) => Array.from(store.keys())[i] ?? null,
	removeItem: (k) => {
		store.delete(k);
	},
	setItem: (k, v) => {
		store.set(k, String(v));
	},
};

Object.defineProperty(globalThis, "localStorage", {
	configurable: true,
	writable: true,
	value: mock,
});
