# v2 Progress Log

> Living doc. Update after every work session. Phases map 1:1 to `IMPLEMENTATION.md`.

## At a glance

- **Current phase:** Phase 6 — Reverse preview + friend-card polish. Phase 5 paused with the globe shipped in its current state; remaining a11y + day/night tuning deferred to post-ship polish.
- **Branch:** `v2`
- **Last updated:** 2026-04-21
- **Next action:** Browser smoke-test the Phase 6 refinements (moon shape, cloud drift, settings-gated day-strip, globe-hosted scrubber), then close Phase 6 and start Phase 7 (ship).

## Phase tracker

Legend: ☐ not started · ◐ in progress · ☑ done · ✗ blocked · — skipped

| Phase | Name                      | Status | Notes                                                         |
| ----- | ------------------------- | ------ | ------------------------------------------------------------- |
| 0     | Foundation cleanup        | ☑      | Merged on `v2`                                                |
| 1     | Data layer rebuild        | ☑      | Merged on `v2`                                                |
| 2     | Better search             | ☑      | Merged on `v2`                                                |
| 3     | Time-of-day visualization | ☑      | Merged on `v2`                                                |
| 4     | Whimsical redesign        | ☑      | All 6 steps merged on `v2`                                    |
| 5     | 3D globe hero             | ☑\*    | Shipped; a11y + day/night tuning deferred (see Phase 5 notes) |
| 6     | Polish + roadmap wins     | ◐      | Scope locked: reverse preview + card polish                   |
| 7     | Ship                      | ☐      | —                                                             |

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

| Date       | Decision                                                                                                                                                                  | Rationale                                                                                                                                                                                                                                                                                                                                                                                           | Alternatives considered                                                                                                                                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-04-19 | Use a phased `v2` branch, not a rewrite on `main`                                                                                                                         | Keeps v1 shippable while v2 matures                                                                                                                                                                                                                                                                                                                                                                 | Trunk-based with feature flags (rejected: too much flag plumbing for a 2-route app)                                                                                                                                                                   |
| 2026-04-19 | Desktop: keep mobile-first, but drop the 480px cap up to ~900px                                                                                                           | Globe deserves real estate on wide screens; cheap win for demos                                                                                                                                                                                                                                                                                                                                     | Full responsive desktop redesign (rejected: scope blow-up)                                                                                                                                                                                            |
| 2026-04-19 | Dark mode is the primary theme; light is a future add-on                                                                                                                  | Dotted globe + whimsical typography read better on dark; avoids a second color pass                                                                                                                                                                                                                                                                                                                 | Light-first, or theme toggle from day one (both rejected: forces palette rework)                                                                                                                                                                      |
| 2026-04-19 | Initial-route bundle budget: ≤250 KB gzipped                                                                                                                              | Forces correct lazy-loading architecture for globe + city DB                                                                                                                                                                                                                                                                                                                                        | 350 KB (too lax), 150 KB (too tight for React + router baseline)                                                                                                                                                                                      |
| 2026-04-19 | Offline-strict search — bundled datasets only, no geocoding APIs                                                                                                          | Preserves PWA offline posture; `@vvo/tzdb` + GeoNames 15K covers realistic queries                                                                                                                                                                                                                                                                                                                  | Hybrid with Nominatim fallback (rejected: network dependency, rate limits)                                                                                                                                                                            |
| 2026-04-19 | Vitest in Phase 0, capped at three baseline tests                                                                                                                         | Protects the offset-math fix from regressing; no coverage theater                                                                                                                                                                                                                                                                                                                                   | Defer tests to post-v2 (rejected: offset bug is easy to reintroduce); full TDD (rejected: overkill)                                                                                                                                                   |
| 2026-04-19 | No analytics in v2                                                                                                                                                        | Matches local-only / offline-strict posture                                                                                                                                                                                                                                                                                                                                                         | Plausible / Umami now (deferred — can bolt on post-ship)                                                                                                                                                                                              |
| 2026-04-19 | Cities dataset: `city-timezones` (7.3K GeoNames-derived, MIT), not raw GeoNames `cities15000`                                                                             | Already-packaged, no build pipeline, covers all the pre-flight test cases (Dhaka/Reykjavik/Ushuaia/Male/Apia/St John's). Preserves offline-strict posture.                                                                                                                                                                                                                                          | Download `cities15000.zip` at build time (rejected: CI fragility + extra pipeline); `all-the-cities` 6.4 MB (rejected: too big)                                                                                                                       |
| 2026-04-19 | Emit one `TimezoneRecord` per IANA id, not per canonical @vvo/tzdb zone                                                                                                   | @vvo/tzdb `group` collapses zones by current offset (e.g. groups `Atlantic/Reykjavik` with `Africa/Abidjan`). A user whose friend was saved as `Atlantic/Reykjavik` must still resolve to Reykjavík, Iceland — not Abidjan. Per-id records preserve this.                                                                                                                                           | Single canonical record + alias map (rejected: can't accurately label aliases with their own city/country)                                                                                                                                            |
| 2026-04-19 | Fuzzy engine: `@leeoniya/ufuzzy` 1.0                                                                                                                                      | 8.7 KB minified (4 KB gzipped), fast enough for a ~7.8K-entry unified haystack, built-in `latinize` covers diacritics. Single-char typo tolerance via `intraMode:1`. Permits ranging into a haystack and clipping to the displayed label.                                                                                                                                                           | `fuse.js` (4× larger, more features we don't need), `flexsearch` (still heavier, no highlight ranges out of the box)                                                                                                                                  |
| 2026-04-19 | Geolocation → timezone via haversine over existing lat/lon, not `tz-lookup`                                                                                               | We already ship lat/lon on every TimezoneRecord + city. Haversine costs nothing extra; `tz-lookup` adds ~1 MB for polygon lookups. Trade-off: slight accuracy loss near coastlines/enclaves, which is fine for a "pick my city" UX.                                                                                                                                                                 | `tz-lookup` bundled (rejected: size), geocoding API (rejected: violates offline-strict)                                                                                                                                                               |
| 2026-04-19 | Dedupe at data layer via `getSearchableTimezones()`, preferring canonical > Region/City > rest                                                                            | Shared between search and geo so neither can surface legacy aliases (`Iceland`, `GB`, `Asia/Dacca`). Safer than the ad-hoc per-module filtering it replaced.                                                                                                                                                                                                                                        | Filter only in search (rejected: geo lookups would still return `Iceland` for Reykjavik coords)                                                                                                                                                       |
| 2026-04-20 | Hand-rolled OKLCH→sRGB conversion in `skyColor.ts`; no `culori` dependency                                                                                                | A 9-anchor sky palette needs only circular-hue lerp + one matrix multiply. Culori tree-shaken is still ~10 KB gzipped; the inline version is ~60 LoC and adds <1 KB. Offline-strict posture unchanged.                                                                                                                                                                                              | Add `culori/fn` subpath import (rejected: size, one more dep for ~40 lines of math)                                                                                                                                                                   |
| 2026-04-20 | SkyDecor overlay (clouds / moon / stars) layered above the gradient                                                                                                       | User ask during Phase 3: "can we have clouds and realistic ones like moon/stars for night time stuff?" Inline SVG paths, hour-bucketed scene picker, all bundled. One scene per card keeps whimsy restrained.                                                                                                                                                                                       | Skip decorative layer (rejected: gradient alone reads generic); Lottie animations (rejected: bundle cost, out of scope for Phase 3)                                                                                                                   |
| 2026-04-20 | Replace Sun/Moon lucide icons on the card with `<SolarArc />`                                                                                                             | The arc encodes day/night _and_ sun-position-through-the-day in one glyph; the binary icon was strictly less information. Adaptive ink via `data-dark` keeps it legible on all sky states.                                                                                                                                                                                                          | Keep both (rejected: crowds the card), emoji-of-the-hour 🌅☀️🌙 (rejected: reads too cartoony against hand-drawn decor)                                                                                                                               |
| 2026-04-20 | Gradient recompute gated to minute precision via `useMemo(minuteKey)`                                                                                                     | Per-second re-render of the time text is free, but recomputing and re-applying gradient CSS vars 60× a minute wastes work and jitters the `background` transition. Minute ticks + 2s CSS crossfade read as continuous motion.                                                                                                                                                                       | Recompute per tick (rejected: jittery transition); recompute per hour only (rejected: visible stepped jumps at hour boundaries)                                                                                                                       |
| 2026-04-20 | "Sky colors" toggle (default on) rather than a "Flat colors" negated toggle                                                                                               | Positive-phrased setting reads better in the UI (`Sky colors: on`) and matches the default state. Same behavior under the hood.                                                                                                                                                                                                                                                                     | Label the control "Flat colors" per `IMPLEMENTATION.md` (rejected: double-negative in the off state)                                                                                                                                                  |
| 2026-04-20 | Phase 4 design approach: DIY in-code, no Figma; iterate the live app                                                                                                      | Solo-dev cadence — the cost of producing Figma deliverables (mood board, hero mocks at 3 times) exceeds their value when we already render the card live with sky gradients. Treat the IMPLEMENTATION.md design list as decisions to make inline, not artifacts to produce.                                                                                                                         | Hire a designer (rejected: out of scope/budget); full Figma flow before code (rejected: serialization overhead for a 1-person loop)                                                                                                                   |
| 2026-04-20 | Display font: **Fraunces** (variable, self-hosted woff2 subset). Body font: **Inter** (self-hosted)                                                                       | Fraunces carries editorial whimsy without leaning twee; variable axes (SOFT, WONK, opsz) give expressive range from one file. Inter as neutral body keeps numerals legible for clock readouts. Both OFL/SIL — safe to self-host.                                                                                                                                                                    | Redaction / PP Editorial New (rejected: paid or harder to subset); Sentient (rejected: less neutral pairing); Google Fonts CDN (rejected: privacy + perf, violates offline-strict spirit)                                                             |
| 2026-04-20 | Mascot: **deferred** — pick only if a natural opportunity emerges during build                                                                                            | Forcing a recurring character is the fastest path to twee. The "one whimsical element per screen" rule is already filled by sky gradients + decor (Phase 3) and editorial typography (Phase 4 step 1).                                                                                                                                                                                              | Commit to a mascot now (rejected: pre-deciding identity work that should follow the rest of the redesign)                                                                                                                                             |
| 2026-04-20 | Phase 4 implementation order: typography → framer-motion add/remove → Reorder.Group → custom card SVGs → empty state → in-app install sheet                               | Each step is independently shippable; ordering puts the highest-aesthetic-payoff lowest-risk work first (typography) and lets later steps build on `framer-motion` once it's in. Drag-to-reorder also closes a roadmap item (pin/reorder) as a free bonus from `Reorder.Group`.                                                                                                                     | Mock everything in Figma first (rejected per design-approach decision); start with motion (rejected: typography sets the tone everything else has to harmonize with)                                                                                  |
| 2026-04-20 | **Fork cobe's sphere shader** into `src/vendor/cobeSun.js` to add `sunDirection` + `nightColor` uniforms; camera stays on the user's home, not the subsolar point         | Upstream cobe's lighting is camera-relative — orienting the camera on the subsolar point puts the full lit hemisphere in front of the camera, so there's never a visible terminator across the rendered face. Adding ~5 lines of fragment-shader math (day/night base-color blend + intensity dim + warm terminator band) gets a visible day/night split without leaving the ~20 KB cobe footprint. | Overlay a terminator shadow in SVG/canvas (rejected: fake-looking edges, extra layout math); swap to `react-globe.gl` with Blue Marble + Black Marble textures (rejected: ~500 KB bundle hit for the spike; revisit if the fork doesn't scale)        |
| 2026-04-20 | Defer remaining Phase 5 items (`webglcontextlost`, list/globe segmented control, keyboard nav, day/night tuning) rather than finishing them before Phase 6                | Globe is usable and the list view is already keyboard-reachable below it. Card polish + reverse preview move the app forward more visibly than a11y polish on a feature most users encounter second. Defensible as post-ship work.                                                                                                                                                                  | Finish Phase 5 first (rejected: delays higher-value Phase 6 work); skip the items entirely (rejected: still want them before a v2.0 final)                                                                                                            |
| 2026-04-20 | Phase 6 scope: **reverse preview + friend-card polish only.** Explicitly drop share links, export/import JSON, working hours, DST badges, dark-mode "finalize" from scope | Local-offline posture makes share/export/import low-utility (user framed it as "waste for a local app"). Working hours + DST badges are niche polish, not flagship. Dark mode is already the primary theme — nothing to "finalize". Keeps Phase 6 shippable in one session.                                                                                                                         | Bundle 3–4 polish items (rejected by user); ship reverse preview alone without card polish (rejected: screenshot revealed clipping bug + dead card space worth fixing together)                                                                       |
| 2026-04-20 | Fix `SkyDecor` clipping by repositioning elements into the vertical safe band instead of changing `preserveAspectRatio` or viewBox aspect                                 | Current `viewBox="0 0 320 110"` with `slice` crops top/bottom heavily on wide desktop cards (8:1+ aspect ratios). Moving the moon + primary decor to vertical center of the viewBox means they survive any amount of top/bottom cropping. Zero coordinate recomputation for the elements that were already centered.                                                                                | Change viewBox to match desktop aspect (rejected: then mobile crops width, same problem flipped); use `meet` with letterboxing (rejected: dead gutters on wide cards); render decor as HTML+CSS (rejected: loses the SVG gradient/filter composition) |
| 2026-04-20 | Day-strip as a thin bottom-aligned gradient with a current-hour marker, not a full 24-column strip or interactive slider                                                  | Visual metaphor needs to read instantly at card density. A continuous gradient (sampled at each hour from `getSkyColors`) + a single `▾` marker is ~30 DOM nodes vs. 24 per card for a column strip. Stays subservient to the time text. Interactive scrubbing becomes the job of the separate reverse-preview control, not this strip.                                                             | 24 hourly cells (rejected: noisy at card density); make the strip draggable as the scrubber (rejected: couples two features; reverse preview works across _all_ cards, a per-card strip wouldn't)                                                     |
| 2026-04-21 | Moon shadow rendered as a shadow disk clipped to the moon disk via `<clipPath>`; offset formula is `r * 2 * phase` (0 = covers disk, 1 = fully off-disk)                  | Previous formula `r * (1 - phase) * 1.4` didn't reach "fully lit" at phase=1 and the unclipped shadow disk was visible as a dark blob on the sky beyond the moon's edge at high phase values. A per-instance clipPath (unique id via `useId`) scopes the shadow to the lit disk at any phase, at one extra SVG node per moon.                                                                       | Keep the unclipped shadow and fudge the offset (rejected: the visible blob is the actual bug, not the math); CSS `mask` on the shadow (rejected: SVG `<mask>` / CSS `mask` is noisier for one shape; `<clipPath>` is the right tool here)             |
| 2026-04-21 | Cloud drift as a CSS `@keyframes` animation on an outer wrapper `<g>`, 90–170 s per cycle, phase-offset per cloud; `prefers-reduced-motion` nulls the keyframes           | Motion should read as "atmosphere over time" not as scrolling. A 6-unit horizontal oscillation over 90–170 s is at the edge of perception — users notice it only if they watch for it. CSS animation composes cleanly since the positioning transform lives on an _inner_ `<g>`. `driftPhase` as negative `animation-delay` makes the staggering deterministic from the JSX, not random per mount.  | Framer-motion `animate` loop (rejected: CSS is zero-JS, zero-cost while off-screen); random per-cloud phase (rejected: non-deterministic re-renders); faster/larger drift (rejected: reads as "something's wrong with my scroll")                     |
| 2026-04-21 | `showDayStrip` as a separate Settings toggle (default on), not coupled to `skyGradient`                                                                                   | User call 2026-04-21: some people want the sky gradient but find the 24-hour strip noisy. Coupling forces one choice on both. Adds one more row to Settings, one more setting key in storage (already back-fills via `DEFAULT_SETTINGS` spread).                                                                                                                                                    | Auto-hide on small cards (rejected: guessing user preference); fold into a future "Card density" mode (rejected: over-engineering for a binary choice)                                                                                                |
| 2026-04-21 | ScrubBar lives inside `GlobeHero`'s dark section, bottom-aligned absolute; restyled glass-on-dark                                                                         | User call 2026-04-21: "Plan a time should be inside the dark background of the globe, we will get some space back that way." Also matches the visual hierarchy — planning-time is a time-domain action, belongs with the globe/clock, not floating above the friends list. Removes a light-themed band from between two dark-ish sections.                                                          | Keep in its own band between globe + list (rejected by user: wastes space); float it over the friends list (rejected: overlays real content, worse than overlaying globe gutter)                                                                      |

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

Status: ☑ complete (2026-04-19)

- [x] Fuzzy engine pick — `@leeoniya/ufuzzy` 1.0
- [x] Lazy-load search index on modal open — `createSearch()` dynamic-imports uFuzzy + `cityMap.json`
- [x] New result row layout — flag + highlighted city + country + IANA id + GMT offset + live local time
- [x] Recents — top 5 MRU IANA ids in `localStorage`, shown on empty-query dropdown
- [x] "Use my current location" — geolocation + haversine across TimezoneRecord + cities; offline-strict
- [x] "Use browser timezone" shortcut — `Intl.DateTimeFormat().resolvedOptions().timeZone`
- [x] Keyboard nav — ↑/↓/Enter/Esc, active row scroll-into-view
- [x] Substring highlight — uFuzzy ranges clipped to label
- [x] Debounce + cap — 80 ms, 20 results

Notes:

- Initial-route bundle: 113 KB gzipped (was 110 KB). Lazy chunks: `uFuzzy` 4 KB, `cityMap` 256 KB — pulled on first modal open, then SW-cached.
- Test coverage: 43 tests (added 18 in Phase 2 — search quality, geolocation → IANA, recents round-trip).
- Search index is a unified haystack over `getSearchableTimezones()` ∪ cities, deduped on output by IANA id. City-level matches (e.g. "Chittagong") still resolve back to the canonical `TimezoneRecord`.
- `Home.tsx` + `FriendModal.tsx` state now hold `TimezoneRecord` directly. The v1 `TimezoneData` shim stays in place for now (not imported by any runtime path — only by its own migration test) and can be retired in Phase 6.
- Geolocation errors (denied, offline, nonsense coords) show inline on the quick-action button; no blocking alerts.

### Phase 3 — Time-of-day visualization

Status: ☑ complete (2026-04-20)

- [x] `src/utils/skyColor.ts` with OKLCH interpolation — 9 anchor palette, shortest-arc hue lerp, hand-rolled OKLCH→sRGB (no `culori` dep)
- [x] Gradient card background via `--sky-top` / `--sky-bottom` custom props on `.friend-card-sky`
- [x] `<SolarArc />` SVG — sundial arc with sun/moon marker, replaces the Sun/Moon lucide icons on the card
- [x] `<SkyDecor />` SVG overlay — hour-bucketed clouds / moon / stars scenes (user-requested addition during Phase 3)
- [x] Minute-gated refresh via `useMemo(minuteKey)` + 2s CSS `background` / `color` crossfade
- [x] `prefers-reduced-motion` disables the crossfade; gradient still renders, just without the fade
- [x] Adaptive text contrast via `data-dark` attribute on the card — light ink when sky lightness < 0.5, dark ink otherwise
- [x] "Sky colors" toggle in Settings (positive phrasing; default on). Flat mode falls back to the v1 glass card

Notes:

- Initial-route bundle: 115.55 KB gzipped (was 113 KB). +2.5 KB for skyColor + SolarArc + SkyDecor + FriendCard split + CSS.
- Test coverage: 49 tests (added 6 in Phase 3 — 5 sky-color smoke tests + 1 settings migration test).
- Extracted card render out of `FriendsList` into `src/components/FriendCard.tsx`. List now handles sort + long-press; card handles time formatting, sky color, decor, and contrast.
- `Settings` type gained `skyGradient: boolean`. `storage.loadSettings()` merges stored payloads over `DEFAULT_SETTINGS` so legacy saves without the key still hydrate cleanly.
- Known not-covered in this phase: headless render of the card to screenshot its gradient (would need jsdom + canvas); deferred to manual browser smoke test.

### Phase 4 — Whimsical redesign

Status: ☑ complete (2026-04-20)

**Design decisions (resolved 2026-04-20, see decision log):**

- [x] Approach: DIY in-code, iterate the live app — no Figma deliverables
- [x] Display font: Fraunces (variable, self-hosted woff2 subset)
- [x] Body font: Inter (self-hosted)
- [x] Tone statement: hand-drawn editorial, soft warm light, restrained whimsy — Mercury Weather meets Things 3
- [x] Mascot: deferred (revisit only if a natural opportunity emerges)
- [x] Micro-interaction spec: decided as we wire framer-motion (spring on add/remove, layout on reorder, scale 0.95 on press already in `native-button`)

**Implementation (sequenced, each independently shippable):**

- [x] Step 1 — Typography overhaul: self-host Fraunces + Inter, apply display to friend names + time, body everywhere else
- [x] Step 2 — `framer-motion` integration: `AnimatePresence` for add/remove with spring transitions
- [x] Step 3 — `Reorder.Group` for drag-to-reorder (also closes the pin/reorder roadmap item)
- [x] Step 4 — Custom card SVGs replacing lucide on the card surface (keep lucide for chrome/utility icons)
- [x] Step 5 — Empty-state SVG illustration + warm copy
- [x] Step 6 — Replace `alert()` install instructions with an in-app sheet

Notes:

- **Step 1 (2026-04-20):** Self-hosted via `@fontsource-variable/fraunces` + `@fontsource-variable/inter` (wght axis only, not full opsz/SOFT/WONK — keeps file size down; can upgrade later). Tailwind v4 `@theme` registers `--font-display` and `--font-body` so utilities `font-display` / `font-body` Just Work. Body default switched to Inter via `index.css`. Display applied to: friend-card name (bumped to `text-2xl`), friend-card time (bumped to `text-3xl` with `tabular-nums`), main `TimeDisplay` clock (replaces `font-mono`), and the empty-state heading. Added `woff2` to the workbox `globPatterns` so fonts cache for offline-strict. **Browser feedback (2026-04-20):** plain wght axis reads "newspaper" not "whimsical" — accepted as-is for now; revisit when we want to dial whimsy higher (full axis + WONK glyphs, or split clock to Inter sans).
- **Step 2 (2026-04-20):** `framer-motion` 12.38.0. `<AnimatePresence initial={false}>` around the friend cards in `FriendsList.tsx`; each card wrapped in a `motion.div` with `layout` so neighbors slide on add/remove. Spring config: `stiffness 380, damping 30, mass 0.8` — snappy without overshoot on a small phone surface. Exit is a 180ms ease-in opacity+scale (springs read sluggish on remove). Replaced inline `h-3` spacer divs with `flex flex-col gap-3` on the container so layout animation has a clean parent. `<MotionConfig reducedMotion="user">` at app root so all motion respects `prefers-reduced-motion` without per-component plumbing.
- **Step 3 (2026-04-20):** `Reorder.Group` axis-y around the card list with `AnimatePresence` retained inside for exit animations. Schema add: `Friend.order: number`. `storage.loadFriends()` backfills `order` alphabetically when legacy payloads load (matches v1 first-render), then user drags take over and persist via existing `useEffect` save path. New friends get `order = max(order) + 1`. Drag is gated behind a `<GripVertical>` handle on the card right edge — `Reorder.Item dragListener={false}` + per-row `useDragControls()` extracted into a `DraggableFriendItem` sub-component. Handle stops `pointerdown`, `mousedown`, **and** `touchstart` propagation — pointer-event stopPropagation alone wasn't enough because React still bubbles the parallel mouse/touch events that the long-press handler listens on, which would have stolen the drag as a context-menu open. `whileDrag={{ scale: 1.03, zIndex: 10 }}` for the lift cue. **Free side benefit:** closes the pin/reorder roadmap item without a separate phase.
- **Step 4 (2026-04-20):** Audited card-surface lucide usage: only `GripVertical` qualified (SolarArc + SkyDecor were already custom from Phase 3, flag is an emoji). New `src/components/DragGrip.tsx` — two stacked rounded pills (the iOS sheet-handle idiom). Reads as "drag me" universally and feels less mechanical than lucide's 6-dot grid. All other lucide usage is chrome (header gear, modal, install, settings, context menu, orientation prompt) and stays per the decision.
- **Step 5 (2026-04-20):** New `src/components/EmptySky.tsx` — hand-rolled SVG of a small dotted globe under a soft halo with two faint orbiting markers ("the friends-to-be"). Uses `currentColor` so it inherits whatever color the parent sets — applied as `text-sky-700` in the empty container, ready to flip for dark mode later. Replaced the lucide `EggOff` placeholder, the heading "No timezones added yet" → **"Nobody on the clock yet"**, and tightened the body copy to one sentence. Heading uses display font + tracking-tight per step 1.
- **Step 6 (2026-04-20):** Replaced both `alert()` calls in `InstallPrompt` with an in-card expandable instructions panel. New `<InstructionsPanel>` sub-component renders a numbered list (numbered chips for each step). The two flows ("ios" Safari vs "fallback" non-PWA browser) share the layout but swap copy. AnimatePresence with `mode="wait"` does a horizontal slide between the CTA view and the instructions view. Back button returns to the CTA; X dismisses entirely. Heading uses display font for tone consistency.
- **Bundle:** initial JS 116.08 KB gzipped after step 1 (was 115.55, +0.5 KB CSS). Step 2 added framer-motion → 158.47 KB gzipped (+42 KB). Step 3 added Reorder + GripVertical → 160.76 KB (+2.3 KB). Steps 4–6 net +0.5 KB → final **161.31 KB gzipped**. Latin-only first paint pulls Fraunces 36.6 KB + Inter 48.3 KB woff2 in parallel — total bytes-on-the-wire ~246 KB, **at** the 250 KB budget ceiling. If Phase 5 globe needs headroom, switch to `LazyMotion` to tree-shake framer-motion.
- **Tests:** 52 (added 2 in step 3 — order-backfill migration, explicit-order round-trip). No new tests in steps 4–6 (pure visual / no logic change worth gating).
- **Roadmap items closed by Phase 4:** pin/reorder (free side benefit of `Reorder.Group`).
- **Not done in this step:** browser visual verification (no headless visual harness in this env; deferred to manual smoke). `tailwind.config.js` still carries a dead `font-system` entry from v1 — Tailwind v4 ignores the JS config without an `@config` directive, and cleanup is out of step-1 scope.

### Phase 5 — 3D globe hero

Status: ☑\* landed with deferred items (2026-04-20)

- [x] Library spike — `cobe` with marker labels, drag-to-rotate, idle auto-rotate
- [x] Subsolar-point calculation utility (`src/utils/subsolar.ts`)
- [x] Lazy-loaded globe section (`GlobeHero` suspends the `Globe` import)
- [x] Shrink `TimeDisplay` header (now a corner clock over the globe)
- [x] Marker component (position + color from `skyColor`; HTML labels projected from cobe's rotation)
- [x] Tap marker → friend detail (`onMarkerTap` scrolls to card)
- [x] Idle auto-rotate (2.5s idle threshold; resumes on pointer interaction)
- [x] Day/night shading via a **forked cobe shader** — vendored at `src/vendor/cobeSun.js` with new `sunDirection` + `nightColor` uniforms; sphere fragment shader blends dot brightness + base color by `dot(worldNormal, sunDir)` and adds a warm atmospheric band at the terminator. Camera is centered on the user's home so the terminator is visible across the rendered face instead of hidden on the far side.

**Deferred (revisit post-ship if needed):**

- [~] `webglcontextlost` handling — defensive; globe reinstates on remount today, good enough for v2
- [~] List/globe segmented control for a11y — list remains reachable below the globe; dedicated toggle deferred
- [~] Keyboard nav across markers — marker buttons are keyboard-reachable via tab order; arrow-key nav deferred
- [~] Day/night look tuning — current first-pass values accepted as "good enough to ship"

Notes:

- Deferral recorded 2026-04-20 after shipping the spike and deciding Phase 6 scope. The card-surface work and reverse preview had higher ROI than continued globe polish.

### Phase 6 — Polish + roadmap wins

Status: ◐ in progress

Scope (locked 2026-04-20):

**Friend-card polish:**

- [x] Fix `SkyDecor` clipping — moved moon + primary clouds into the vertical safe band (y ∈ [35, 75] of the 110-unit viewBox) so they survive heavy top/bottom cropping on 8:1+ desktop cards. Dawn/dusk/night decor y-coordinates rewritten across the board.
- [x] Tune starfield density on night/dusk scenes — night went 11 → 21 elements, dusk 4 → 8, all clustered in the safe band. Reads as a real starfield now.
- [x] Add a 24-hour day-strip along the bottom of each card — new `<DayStrip>` component renders a 25-stop horizontal gradient sampled from `SKY_HORIZON_BY_HOUR` (a module-load constant pre-computed from `skyColor` anchors) with a current-hour marker tick. Gated by the `showDayStrip` setting (default on); independently togglable from the sky-gradient setting.
- [x] Fix moon shape — shadow disk is now clipped to the moon disk via a per-instance `<clipPath>` (unique id via `useId`), and the offset formula corrected to `r * 2 * phase` so phase=1 reads as full, phase=0 as new, phase=0.5 as half. Eliminates the "dark blob beside the moon" bug at high phase values.
- [x] Slow cloud drift — each cloud now animates via a CSS `@keyframes sky-cloud-drift` on an outer wrapper `<g>`, with 90–170 s per cycle and a per-cloud `driftPhase` applied as a negative `animation-delay` so they never move in lockstep. `prefers-reduced-motion` stubs the keyframes.

**Feature:**

- [x] Reverse preview / time scrubber — new `<ScrubBar>` lives inside `GlobeHero`'s dark section, bottom-aligned absolute; glass-on-dark restyle (`bg-black/30 backdrop-blur-md border-white/15` panel; amber accent when active). Collapsed: "Plan a time" pill; expanded: display-font preview clock + range slider (-12h to +24h, 15-min snap) + "Now" reset + close ×. `Home.tsx` derives `displayTime = currentTime + offsetMinutes * 60_000` and threads it to both `GlobeHero` (corner clock + marker colors) and `FriendsList` (card times + day-strip marker). Globe sun direction intentionally stays on real `Date.now()` — the globe represents "now on Earth" even while the cards show the plan.

**Settings additions:**

- [x] `Settings.showDayStrip: boolean` (default `true`). Existing `storage.loadSettings()` spread over `DEFAULT_SETTINGS` back-fills the new key for legacy payloads. Storage round-trip + default + back-fill tests updated.

**Rejected from Phase 6 scope:**

- Share links (`?add=...`), export/import JSON — user call 2026-04-20: low value for a local offline app with no cross-device posture.
- Working hours per friend, DST badges, dark mode "finalize" — nice-to-haves, not blocking ship.

Notes:

- **Bundle (2026-04-21):** initial JS 162.96 KB gzipped; CSS 9.19 KB gzipped. +~0.4 KB over the previous 162.56 KB for the moon `<clipPath>` + cloud drift styles + scrubber dark variant + settings toggle row. Still well inside the 250 KB initial-route ceiling.
- **Tests:** 56 passing. Storage tests updated for the new `showDayStrip` key (round-trip, default, legacy back-fill).
- **Preview-time semantics:** `displayTime` ticks every second (offset is fixed; `currentTime` advances), so the planned time drifts forward live. Acceptable — it matches "time is always flowing, your plan moves with it". Freezing the preview would require latching `currentTime` on scrub-start and is deliberately out of scope.
- **Globe-vs-card divergence in preview mode:** card colors + corner clock follow the preview; globe's sun direction follows real-now. Documented as intentional (globe = "now on Earth"). If that reads as a bug during playtest, thread `displayTime` into the cobe tick loop's `getSubsolarPoint()`.
- **Not covered by tests:** the visual refinements (moon shape, cloud drift, scrubber in dark area) are pure CSS/SVG changes with no logic boundary worth unit-gating. Manual browser smoke test is the next gate before closing Phase 6.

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

- Globe library pick — needs the Phase 5 spike before committing.

## Lessons / retro notes

One-liners captured during the work. Useful to feed back into later phases or a future v3 plan.

- —
