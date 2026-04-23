# v2 Implementation Plan

> How we propose to actually build v2. Sequenced by dependency, not priority. Each phase is a logical checkpoint — a branch + PR worth of work. None of this is committed until the user signs off on a phase.
>
> Companion docs:
>
> - `ARCHITECTURE.md` — v1 state of the codebase
> - `KNOWN_ISSUES.md` — bugs + tech debt that v2 should clean up
> - `V2_ROADMAP.md` — feature ideas and research
> - `PROGRESS.md` — live tracker, updated as phases land

## Guiding principles

1. **Ship thin slices.** Each phase ends with a working app, deployable. No multi-phase "big bang" rewrites.
2. **Data layer before UI.** Anything that needs lat/lon (globe markers, time-of-day precision, better search) shares a data foundation — build that once.
3. **Keep v1 behavior reachable** during the transition. A feature flag or route switch lets us compare v1 vs v2 while building.
4. **Respect the PWA posture.** Offline-first, no required network, bundle budget matters.
5. **Design before code** for the two visual features (whimsy, globe). A Figma mock beats three coding attempts.
6. **Accessibility and reduced-motion** get considered _in_ each phase, not as a cleanup pass.

## Branching / release strategy

- New long-lived branch: `v2` off `main`. All phase PRs target `v2`, not `main`, until v2 is ready to ship.
- Each phase is one PR (or a small stack). Squash-merge with a scoped conventional-commit title: `feat(globe): …`, `refactor(data): …`, `fix(tz-offset): …`.
- Tag `v2.0.0-alpha.N` after each phase for easy rollback / sharing.
- Keep `main` as the live v1 until phase 7 is merged and smoke-tested.

## Pre-flight: decisions needed before Phase 1

These unblock the plan. Ask before starting Phase 1:

1. **Mobile-only or add a real desktop layout?** Globe aesthetic works better with more real estate.
2. **Dark mode: required, optional, or deferred?** Globe + whimsy push toward dark-first; decide now so color systems aren't redone.
3. **Bundle budget target** — e.g., "≤300 KB gzipped for first paint". Informs globe library choice (`cobe` vs `react-globe.gl`).
4. **Offline-strict or online-allowed?** Gates whether remote geocoding is ever acceptable for search.
5. **Testing bar** — do we add Vitest now, or keep shipping without tests?
6. **Analytics** — any, or none? Affects decisions about "which features did users use".

## Phases

### Phase 0 — Foundation cleanup (no user-visible change)

**Goal:** clear the debt so the next phases don't step on it.

- Extract shared types into `src/types.ts` (`Friend`, `Settings`, `TimezoneData`)
- Fix half/quarter-hour offset rounding (`FriendsList.getTimezoneOffset`)
- Fix edit-friend pre-select (`Home.openModal` — direct lookup instead of `searchTimezones("")`)
- Remove dead code: `components/SettingsPanel.tsx`, unused `showSettings` prop on `TimeDisplay`
- De-dupe `getCountryForTimezone` (`FriendsList` local copy → `utils/countryFlags.ts` export)
- Consolidate manifests — delete `public/manifest.json` OR delete the inline one in `vite.config.ts` (pick one source)
- Add `ErrorBoundary` around `<Routes>`
- Replace `Date.now().toString()` id with `crypto.randomUUID()`
- Set up Prettier + EditorConfig, normalize tabs/spaces
- Add Vitest + one sanity test per utility (`searchTimezones`, `getDayOrNight`, offset math)
- Wire a minimal GitHub Actions workflow: `pnpm install && pnpm lint && pnpm build && pnpm test`

**Exit criteria:** green CI, no regression vs v1 on a manual smoke test, `pnpm build` is under current size or lower.

**Rough effort:** 1 focused session.

---

### Phase 1 — Data layer rebuild

**Goal:** one canonical timezone/city dataset with lat/lon, shared by every v2 feature.

- Decide dataset:
  - **Baseline**: `@vvo/tzdb` for IANA zones + metadata + lat/lon.
  - **Search extras**: GeoNames `cities15000` (filtered subset, gzipped < 1 MB) for free-text city search.
- Replace `src/timezones.ts` with:
  - A thin `src/data/timezones.ts` that re-exports the curated list from `@vvo/tzdb`, shaped to a new internal `TimezoneRecord` interface with `{ id, city, country, countryCode, lat, lon, aliases, displayName }`.
  - A separate `src/data/cities.ts` (or lazy-loaded chunk) that imports the GeoNames slice.
  - Keep `searchTimezones()` as a compat shim for now; Phase 2 rewrites it.
- Remove `src/generateTimezones.ts` and `docs/latest.json` (no longer needed).
- Migration: `storage.loadFriends` already tolerates missing `timezoneDisplay`. Confirm existing saved friends (IANA id + display string) continue to load — write a migration test.

**Exit criteria:** app behaves identically to Phase 0, but friends now have lat/lon derivable from their stored `timezone` id.

**Risks:** `@vvo/tzdb` may not carry every zone in the current `timezones.ts`. Write a diff script and log any missing zones before merging.

---

### Phase 2 — Better city/timezone search

**Goal:** land feature #4 from the v2 vision. First visible UX improvement.

- Pick fuzzy engine — tentative: **`uFuzzy`** for the 30K-city index, `fuse.js` if `uFuzzy` integration proves painful.
- Build a lazy-loaded search module: when the Add/Edit modal opens, `import('./search/index')` pulls the city index.
- Rewrite `FriendModal`'s dropdown to show:
  - Flag + city + country
  - IANA id (dimmed)
  - Current UTC offset (`GMT+5:30`)
  - Current local time preview
- Add recents (top 3 from `localStorage`).
- Add "Use my current location" (`navigator.geolocation` + `tz-lookup` for lat/lon → IANA).
- Add "Use browser timezone" shortcut (`Intl.DateTimeFormat().resolvedOptions().timeZone`).
- Keyboard nav on desktop (arrow keys, enter to pick, esc to close).
- Debounce at 80 ms, cap results at 20.
- Highlight matched substrings in results.

**Exit criteria:** query any of: _Dhaka, Reykjavik, Ushuaia, Male, Apia, St John's_ and get the right answer in one keystroke, ranked by population.

**Rough effort:** 2 sessions.

---

### Phase 3 — Time-of-day visualization

**Goal:** feature #3. Every friend card conveys their time-of-day at a glance.

- Add `src/utils/skyColor.ts`:
  - `getSkyColor(date, timezone): { top, bottom }` — hour-based color pair from a curated palette.
  - Use `culori` Oklch interpolation between anchor points.
  - Optional: accept `{ lat, lon }` and use `suncalc` for a precise solar-elevation-driven color instead of hour buckets. Ship hour-based first, upgrade later.
- Apply to `FriendCard` as:
  - Gradient card background (`--sky-top` / `--sky-bottom` custom props)
  - A small solar-arc icon component (`<SolarArc hour={n} />`) — SVG, ~50 lines
- Recompute color every minute, not every second. Crossfade with `transition: background 2s ease`.
- Respect `prefers-reduced-motion` (no crossfade, instant swap).
- Ensure text AA-contrast on every gradient — add a subtle glass overlay behind text if needed.
- Add a "flat colors" toggle in Settings for users who don't want gradients.

**Exit criteria:** open the app with friends across 6+ hours spread; the cards should visibly differ without reading the time.

**Rough effort:** 2 sessions.

---

### Phase 4 — Whimsical redesign of the friends list

**Goal:** feature #2. Identity moment — the app stops looking like every other template app.

- **Do the design work first, in Figma.** Deliverables before writing code:
  - Mood board (6–10 pinned references)
  - Display font + body font choice (self-hosted woff2, subset)
  - Hero card mock at 3 local times (morning / afternoon / night) — proves Phase 3 + Phase 4 work together
  - Empty-state illustration
  - Mascot (optional, one character if we do it)
  - Micro-interaction spec (add, remove, long-press, reorder)
- Implementation:
  - Add `framer-motion`, wrap list in `AnimatePresence` + `Reorder.Group` (enables drag-to-reorder as a free bonus — overlap with the "pin/reorder" roadmap item).
  - Replace lucide icons on the card with custom SVGs that match the illustrated style (keep lucide for utility/chrome icons).
  - Typography overhaul: display font on friend names + time, body sans on everything else.
  - Replace `alert()` calls (iOS install instructions) with a proper in-app sheet.
  - Empty state: Lottie or hand-drawn SVG with a short, warm copy.
- Keep light mode + dark mode in mind if dark-mode decision is "yes".

**Exit criteria:** side-by-side with v1, the list feels hand-crafted and not template-y. Measured by the user saying "yes, that's it."

**Rough effort:** 3+ sessions, gated by design.

---

### Phase 5 — 3D globe hero

**Goal:** feature #1. The flagship v2 moment.

- **Prototype spike first** (timeboxed to one session) in a sandbox branch:
  - Build a minimal `cobe` globe with 3 hardcoded markers and drag-to-rotate.
  - Compute subsolar point from current UTC and offset cobe's rotation so the lit side matches.
  - Verify it feels right. If not, try `react-globe.gl` with `hexPolygonsData` in the same spike.
- Ship the chosen library as a lazy-loaded route or section (dynamic import — not in first paint).
- Shrink the `TimeDisplay` header to a small top-left corner element.
- Friend markers:
  - Position by lat/lon (from Phase 1 data)
  - Color by time-of-day (reuses Phase 3 `getSkyColor` — palette consistency)
  - Tap → open the friend's detail / edit
- Idle auto-rotation, pause on touch.
- Fallback for `webglcontextlost` + low-end devices: swap to a 2D equirectangular canvas fallback using the same data (optional, time-permitting).
- Accessibility: keep the list view reachable (a "list / globe" segmented control), arrow-key navigation across markers.

**Exit criteria:** opens in ≤1.5 s on a mid-tier phone, spinning at 60 fps on modern hardware, 30 fps floor on older. Markers accurate, lit side matches real sun position.

**Rough effort:** 3+ sessions. This is the highest-risk phase — do the spike before committing.

---

### Phase 6 — Polish + remaining roadmap wins

Pick from `V2_ROADMAP.md` based on what survived playtesting:

- Pin / favorite friends
- Reverse preview ("if I start a call at 4pm, what time is it for them?")
- Working hours per friend
- Share links (`?add=America/Tokyo&name=Akira`)
- Export / import JSON
- DST awareness badges
- Dark mode finalized

**Exit criteria:** user is happy enough to call it v2.

---

### Phase 7 — Ship

- Bump version in `package.json`.
- Merge `v2` → `main`.
- Tag `v2.0.0`.
- Update `README.md` (currently still the Vite template readme — replace).
- Update `docs/ARCHITECTURE.md` to describe v2's state (archive the v1 version or mark sections as historical).
- Close out `PROGRESS.md` with a summary + lessons learned.

## What this plan deliberately doesn't do

- **No backend, no auth, no cloud sync** in v2 scope. Local-first stays.
- **No native wrap (Capacitor / Tauri)** — PWA only. Revisit for v3 if needed.
- **No i18n** in v2 — English only, but we avoid baking English strings into data layers so it's addable later.
- **No calendar / notifications integration** — bigger surface than v2 can afford.
- **No analytics** unless the user explicitly opts in during pre-flight.

## Rough effort estimate

| Phase | Effort (sessions) | Risk                  |
| ----- | ----------------- | --------------------- |
| 0     | 1                 | low                   |
| 1     | 1–2               | low                   |
| 2     | 2                 | medium (fuzzy tuning) |
| 3     | 2                 | low (pure visual)     |
| 4     | 3+ (design-gated) | medium                |
| 5     | 3+ (spike first)  | high                  |
| 6     | 1–3               | low                   |
| 7     | 0.5               | low                   |

"Session" = a focused working block, not a calendar day.
