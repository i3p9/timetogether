# Known Issues & Tech Debt (v1 → v2)

> Verify each item against current code before acting — code may have changed. Line numbers cited are from v1 (`main` at commit `51a385f`).

## Bugs

### 1. Offset rounding drops half/quarter-hour timezones

`src/components/FriendsList.tsx:61-70` — `getTimezoneOffset` does `Math.round((userOffset - friendOffset) / 60)`. For users or friends in IST (+5:30), NPT (+5:45), ACST (+9:30), NST (−3:30), etc., the displayed offset is wrong by up to 45 minutes. The `toLocaleString` round-trip also has DST edge cases around transition hours.

**Fix direction**: use `Intl.DateTimeFormat(..., { timeZoneName: 'shortOffset' })` and parse the offset, or compare via `Intl.DateTimeFormat` parts in both zones. Display as `+5:30` not just `+5`.

### 2. Editing a friend may fail to pre-select their timezone

`src/pages/Home.tsx:138-141` — when opening the edit modal:

```ts
const timezoneData = searchTimezones("").find(
	(tz) => tz.id === friend.timezone
);
```

`searchTimezones("")` returns only the **first 50 entries** (see `timezones.ts:5078`). Any friend whose timezone doesn't appear in that slice will have `selectedTimezone` set to `null`, and saving will fall through the `!selectedTimezone` guard and silently do nothing.

**Fix direction**: look up directly in `TIMEZONE_DATA.find(...)` or expose a `getTimezoneById(id)` helper.

### 3. `TIMEZONE_DATA` ids are not unique

Multiple entries share the same IANA id (e.g., every US state that falls under `America/Chicago` has its own row for search purposes). `Array.find(tz => tz.id === friend.timezone)` returns whichever entry comes first alphabetically, which may not be the one the user originally picked.

This affects:

- `FriendsList.getCountryForTimezone` (always returns "US" for American zones — usually fine)
- `Home.openModal` pre-select (may show e.g. "Alabama, AL" when the user originally picked "Nashville, TN")

**Fix direction**: store the full selected `TimezoneData` (or at least its `displayName` + state row) on the friend, not just the IANA id. `timezoneDisplay` is already persisted — just trust it over re-derivation.

### 4. `InstallPrompt` dev-fallback captures stale state

`src/components/InstallPrompt.tsx:70-91` — the effect closes over `deferredPrompt` and `isInstalled` but has `[]` deps and an eslint-disable. The `setTimeout` always sees the initial `null` / `false` values, so the prompt may show even after the user already installs during that 2s window.

Also the effect's cleanup function is only returned in the dev branch — in prod, the `beforeinstallprompt` / `appinstalled` listeners are never removed on unmount.

### 5. OrientationPrompt shows on every desktop visit

`src/components/OrientationPrompt.tsx:13-14` — `shouldShow = (isMobile && isLandscape) || isDesktop`. Desktop users see the "Best in Portrait Mode" nag once per hour forever. Consider either dropping the desktop branch or gating it behind a "don't show again" (not just 1-hour cooldown).

### 6. Duplicate `getCountryForTimezone` implementations

- `src/utils/countryFlags.ts:201-206` — exported helper.
- `src/components/FriendsList.tsx:54-59` — locally re-implemented.

They're identical but can drift. Delete the local copy, import from utils.

### 7. `SettingsPanel.tsx` is dead code

Not imported anywhere. The inline panel was replaced by the full `/settings` page. Delete it in v2.

### 8. `TimeDisplay` has an unused prop

`showSettings: boolean` is declared in `TimeDisplayProps` but never read inside the component. Home passes `false` to it. Remove.

### 9. `ContextMenu` positions twice

`src/components/ContextMenu.tsx:74-78` — the `style={{ left: x, top: y }}` is set on the JSX, then a `useEffect` measures the rect and may reassign `left`/`top` to keep the menu on-screen. There's a single-frame flash when the adjustment fires. Use `useLayoutEffect` or set an initial off-screen position.

### 10. `FriendsList` long-press stores timeout IDs on DOM nodes

`src/components/FriendsList.tsx:138-189` — `(element as any).longPressTimeout` is assigned ad-hoc. Works but is fragile (different elements for start vs clear because `document.querySelector` is used in `clear`). Move to a `useRef<Map>` keyed by friend id.

### 11. `useEffect` races on time-of-day colors

`Home.tsx:getTimeOfDay` — the gap between "Night" (21–02) and "Early morning" (05–08) is the _default return_ `["Late night", "red"]`, but "Night" is orange and "Late night" is red. Night→Late night→Early morning is orange→red→red which feels inverted. Consider re-bucketing.

### 12. `Home.getTimeOfDay` uses `new Date(date.toLocaleString(...))`

This pattern loses precision and is locale-sensitive in ways that bit us (see #1). Prefer `Intl.DateTimeFormat().formatToParts(date)` with `timeZone` and read the `hour` part directly.

### 13. `friend.id = Date.now().toString()`

Collision-possible if a user taps Save twice fast. Unlikely but use `crypto.randomUUID()` (or a counter + timestamp) instead.

### 14. Missing cleanup on `beforeinstallprompt` listener in prod path

See #4.

### 15. `public/manifest.json` vs `vite.config.ts` drift

Two manifests with different icon sets. Pick one source of truth (the VitePWA-generated one, driven from `vite.config.ts`) and delete the static file, or vice versa.

### 16. Timezone search is case-sensitive for `searchTerms` already-lowercased

`searchTimezones` lowercases the query and checks `searchTerms.some(term => term.includes(searchTerm))`. The data generator lowercases all `searchTerms`, but `city` / `region` / `country` are compared via `toLowerCase()` — fine. Worth noting: the search does `includes`, so a query like "new" matches "New York", "New Zealand", "New Delhi" — expected, but sorted alphabetically after exact matches, which means "exact" ranking only triggers if the user's input equals the whole city name.

### 17. No error boundary

A render error in any child will white-screen the app. Not critical for v1 scope but easy to add.

## Tech debt / smaller things

- **Duplicate type definitions**: `Friend` and `Settings` are redeclared in `App.tsx`, `Home.tsx`, `FriendModal.tsx`, `FriendsList.tsx`, `storage.ts`. Extract to `src/types.ts`.
- **Mixed indentation**: tabs in components/pages, 2-space in `App.tsx`/`storage.ts`/`PWABadge.tsx`. Add Prettier + EditorConfig.
- **`tailwind.config.js` `primary` palette is unused** — components reference `sky-*` / `cyan-*` directly.
- **`src/hooks/` is empty** — remove or start using it.
- **`test-search.js` and `test-storage.js` are ad-hoc scripts**, not a test suite. If v2 grows, add Vitest.
- **No CI** — no GitHub Actions, no lint-on-commit.
- **`generateTimezones.ts`** has `// @ts-nocheck` at the top — acceptable for a one-shot script but means it can silently rot.
- **Body-scroll lock** in `App.css` (`html, body { position: fixed }`) can break accessibility and pull-to-refresh on some Android browsers. Test before shipping.
- **No loading / error state** when `localStorage` is unavailable (private mode Safari). `storage.ts` catches and logs but UI doesn't surface the failure.
- **`alert()` used for iOS install instructions** — ugly. Replace with an in-app sheet.
- **No analytics / telemetry** — can't tell which timezones are most searched, install conversion, etc. Consider a privacy-respecting option for v2.
- **No dark mode** — all colors assume light theme.
- **Time updates re-render the whole tree every second**. Negligible at current scale but consider moving the ticking clock into a child so friends list doesn't re-render if its data didn't change.
