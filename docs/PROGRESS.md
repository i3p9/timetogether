# v2 Progress Log

> Living doc. Update after every work session. Phases map 1:1 to `IMPLEMENTATION.md`.

## At a glance

- **Current phase:** Phase 1 complete — ready to start Phase 2 (better search)
- **Branch:** `v2`
- **Last updated:** 2026-04-19
- **Next action:** tag `v2.0.0-alpha.1`, start Phase 2 (uFuzzy + lazy search module).

## Phase tracker

Legend: ☐ not started · ◐ in progress · ☑ done · ✗ blocked · — skipped

| Phase | Name                      | Status | Notes          |
| ----- | ------------------------- | ------ | -------------- |
| 0     | Foundation cleanup        | ☑      | Merged on `v2` |
| 1     | Data layer rebuild        | ☑      | Merged on `v2` |
| 2     | Better search             | ☐      | —              |
| 3     | Time-of-day visualization | ☐      | —              |
| 4     | Whimsical redesign        | ☐      | Design-gated   |
| 5     | 3D globe hero             | ☐      | Spike first    |
| 6     | Polish + roadmap wins     | ☐      | —              |
| 7     | Ship                      | ☐      | —              |

## Pre-flight decisions

All six resolved 2026-04-19.

| #   | Question                                          | Decision                                                                                                                                                      | Decided on |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | Mobile-only or add a real desktop layout?         | Mobile-first, but remove the 480px `#root` cap — let the layout breathe up to ~900px on desktop so the globe has room. Full responsive redesign out of scope. | 2026-04-19 |
| 2   | Dark mode — required / optional / deferred?       | Dark-first. Light mode can come later as an option. Phase 3 palette + Phase 4 typography are chosen against a dark base.                                      | 2026-04-19 |
| 3   | Bundle budget target for first paint?             | ≤250 KB gzipped initial route. Globe + city DB must be lazy-loaded.                                                                                           | 2026-04-19 |
| 4   | Offline-strict or online-allowed (for geocoding)? | Offline-strict. `@vvo/tzdb` + GeoNames `cities15000` only; no Nominatim / Google Places.                                                                      | 2026-04-19 |
| 5   | Add Vitest now, or later?                         | Add in Phase 0 with a low bar — three baseline tests: offset math, day/night boundaries, storage round-trip. No coverage chase.                               | 2026-04-19 |
| 6   | Analytics — any, or none?                         | None for v2. Stays consistent with the local-only posture. Revisit post-ship if needed.                                                                       | 2026-04-19 |

## Decision log

Append each meaningful decision as a new row — includes scoping decisions, library picks, design calls, and scope cuts. Don't edit old rows; add a new one noting the change.

| Date       | Decision                                                                                      | Rationale                                                                                                                                                                                                                                                 | Alternatives considered                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 2026-04-19 | Use a phased `v2` branch, not a rewrite on `main`                                             | Keeps v1 shippable while v2 matures                                                                                                                                                                                                                       | Trunk-based with feature flags (rejected: too much flag plumbing for a 2-route app)                                             |
| 2026-04-19 | Desktop: keep mobile-first, but drop the 480px cap up to ~900px                               | Globe deserves real estate on wide screens; cheap win for demos                                                                                                                                                                                           | Full responsive desktop redesign (rejected: scope blow-up)                                                                      |
| 2026-04-19 | Dark mode is the primary theme; light is a future add-on                                      | Dotted globe + whimsical typography read better on dark; avoids a second color pass                                                                                                                                                                       | Light-first, or theme toggle from day one (both rejected: forces palette rework)                                                |
| 2026-04-19 | Initial-route bundle budget: ≤250 KB gzipped                                                  | Forces correct lazy-loading architecture for globe + city DB                                                                                                                                                                                              | 350 KB (too lax), 150 KB (too tight for React + router baseline)                                                                |
| 2026-04-19 | Offline-strict search — bundled datasets only, no geocoding APIs                              | Preserves PWA offline posture; `@vvo/tzdb` + GeoNames 15K covers realistic queries                                                                                                                                                                        | Hybrid with Nominatim fallback (rejected: network dependency, rate limits)                                                      |
| 2026-04-19 | Vitest in Phase 0, capped at three baseline tests                                             | Protects the offset-math fix from regressing; no coverage theater                                                                                                                                                                                         | Defer tests to post-v2 (rejected: offset bug is easy to reintroduce); full TDD (rejected: overkill)                             |
| 2026-04-19 | No analytics in v2                                                                            | Matches local-only / offline-strict posture                                                                                                                                                                                                               | Plausible / Umami now (deferred — can bolt on post-ship)                                                                        |
| 2026-04-19 | Cities dataset: `city-timezones` (7.3K GeoNames-derived, MIT), not raw GeoNames `cities15000` | Already-packaged, no build pipeline, covers all the pre-flight test cases (Dhaka/Reykjavik/Ushuaia/Male/Apia/St John's). Preserves offline-strict posture.                                                                                                | Download `cities15000.zip` at build time (rejected: CI fragility + extra pipeline); `all-the-cities` 6.4 MB (rejected: too big) |
| 2026-04-19 | Emit one `TimezoneRecord` per IANA id, not per canonical @vvo/tzdb zone                       | @vvo/tzdb `group` collapses zones by current offset (e.g. groups `Atlantic/Reykjavik` with `Africa/Abidjan`). A user whose friend was saved as `Atlantic/Reykjavik` must still resolve to Reykjavík, Iceland — not Abidjan. Per-id records preserve this. | Single canonical record + alias map (rejected: can't accurately label aliases with their own city/country)                      |

## Per-phase notes

### Phase 0 — Foundation cleanup

Status: ☑ complete (2026-04-19)

- [x] Extract shared types to `src/types.ts`
- [x] Fix offset rounding (half/quarter-hour) — new `src/utils/offset.ts` using `Intl.DateTimeFormat` `shortOffset`
- [x] Fix edit-friend pre-select — match against `TIMEZONE_DATA` by id
- [x] Delete dead code (`SettingsPanel.tsx`, `showSettings` prop)
- [x] De-dupe `getCountryForTimezone` — single source in `src/utils/countryFlags.ts`
- [x] Consolidate manifests — VitePWA inline manifest is source of truth; deleted `public/manifest.json`
- [x] Add `ErrorBoundary` — class component wrapping `<Routes>` in `App.tsx`
- [x] `crypto.randomUUID()` for friend ids
- [x] Prettier + EditorConfig — tabs, `.prettierrc.json`, `.editorconfig`, `.prettierignore`
- [x] Vitest + baseline tests — 19 tests across offset, dayNight, storage (Node env + in-memory localStorage polyfill)
- [x] GitHub Actions CI — `.github/workflows/ci.yml` runs lint, format:check, test, build on `main` + `v2`

Notes:

- Node 22+ experimental `--localstorage-file` (auto-enabled by vitest) clobbers jsdom/happy-dom localStorage; fixed with a minimal in-memory `Storage` polyfill in `src/test-setup.ts` and switched vitest to `environment: "node"`.
- Pre-existing lint noise (generated `src/timezones.ts`, `dev-dist` SW artifacts, one-off scripts) was scoped out via eslint ignores rather than fixed — those files retire in Phase 1.

### Phase 1 — Data layer rebuild

Status: ☑ complete (2026-04-19)

- [x] Pick `@vvo/tzdb` 6.198.0 — all 334 v1 IANA ids resolve via `rawTimeZones[].group`
- [x] New `src/data/timezones.ts` with `TimezoneRecord` (id + canonicalId + city + country + countryCode + lat + lon + alternativeName + mainCities + displayName + rawOffsetInMinutes)
- [x] New `src/data/cities.ts` — `loadCities()` lazy-imports `city-timezones/data/cityMap.json`
- [x] Compat shim at `src/timezones.ts` preserves v1 `TIMEZONE_DATA` / `searchTimezones` / `getUniqueTimezones` on top of the new layer; diacritics-folded search
- [x] Deleted `src/generateTimezones.ts` + `docs/latest.json`
- [x] Migration tests — `src/data/migration.test.ts` covers v1-payload load and the `Atlantic/Reykjavik` regression

Notes:

- Build-time generator at `scripts/build-tz-data.mjs` emits `src/data/timezone-records.generated.ts` (553 records) from `@vvo/tzdb` + `city-timezones`. Zones absent from `city-timezones` fall back to a hand-picked coord table in the script (~70 small territories + legacy aliases).
- Initial-route bundle: 110 KB gzipped (was ~105 KB). `city-timezones` tree-shaken — lazy import chunks out only when Phase 2 calls `loadCities()`.
- Test coverage: 25 tests (added 6 in Phase 1). Critical regression covered: `Atlantic/Reykjavik` → Reykjavík, Iceland, not Abidjan.

### Phase 2 — Better search

Status: ☐ not started

- [ ] Fuzzy engine pick (tentatively `uFuzzy`)
- [ ] Lazy-load search index on modal open
- [ ] New result row layout (flag + city + IANA + offset + local time)
- [ ] Recents
- [ ] "Use my current location"
- [ ] "Use browser timezone" shortcut
- [ ] Keyboard nav
- [ ] Substring highlight
- [ ] Debounce + cap

Notes:

- —

### Phase 3 — Time-of-day visualization

Status: ☐ not started

- [ ] `src/utils/skyColor.ts` with Oklch interpolation
- [ ] Gradient card background via CSS custom props
- [ ] `<SolarArc />` SVG component
- [ ] 1-min refresh + 2s crossfade
- [ ] `prefers-reduced-motion` handling
- [ ] Text contrast pass
- [ ] "Flat colors" toggle in Settings

Notes:

- —

### Phase 4 — Whimsical redesign

Status: ☐ not started

**Design deliverables (must precede code):**

- [ ] Mood board
- [ ] Font choices (display + body)
- [ ] Hero card mock at 3 times of day
- [ ] Empty-state illustration
- [ ] Mascot decision
- [ ] Micro-interaction spec

**Implementation:**

- [ ] `framer-motion` integration
- [ ] `Reorder.Group` list
- [ ] Custom SVG icons on cards
- [ ] Typography overhaul
- [ ] Replace `alert()` with in-app sheet
- [ ] Empty state

Notes:

- —

### Phase 5 — 3D globe hero

Status: ☐ not started

- [ ] Library spike (timeboxed 1 session: `cobe` first, `react-globe.gl` fallback)
- [ ] Subsolar-point calculation utility
- [ ] Lazy-loaded globe route/section
- [ ] Shrink `TimeDisplay` header
- [ ] Marker component (position + color)
- [ ] Tap marker → friend detail
- [ ] Idle auto-rotate
- [ ] `webglcontextlost` handling
- [ ] List/globe segmented control for a11y
- [ ] Keyboard nav across markers

Notes:

- —

### Phase 6 — Polish + roadmap wins

Status: ☐ not started

Pick from `V2_ROADMAP.md` — list will be finalized after Phase 5 playtest:

- [ ] —

Notes:

- —

### Phase 7 — Ship

Status: ☐ not started

- [ ] Version bump
- [ ] Merge `v2` → `main`
- [ ] Tag `v2.0.0`
- [ ] Rewrite `README.md`
- [ ] Refresh `ARCHITECTURE.md` for v2
- [ ] Close out this log

Notes:

- —

## Open questions / blockers

Things that need a human answer before they unblock work. Convert to "Decision log" entries once resolved.

- Design-gated Phase 4: do we hire a designer, DIY, or lean heavily on pre-made illustration packs?
- Globe library pick — needs the Phase 5 spike before committing.

## Lessons / retro notes

One-liners captured during the work. Useful to feed back into later phases or a future v3 plan.

- —
