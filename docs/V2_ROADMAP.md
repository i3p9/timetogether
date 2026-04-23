# v2 Roadmap — Ideas & Open Questions

> Brain-dump of things v2 could tackle. Not a committed plan — the user will pick which of these to actually build. Presented as options with trade-offs, not decisions.

---

## Signature v2 features (user vision)

These are the four directions the user called out as the core of v2. Documentation + research only for now; no implementation committed. Libraries mentioned are candidates to evaluate, not endorsements — verify latest versions/licenses before picking.

### 1. Interactive 3D globe as the hero

**The vision.** Replace the chunky `#075985` top bar with a minimal header — user's own time shrunk to a corner (top-left) in light/small type — and let a rotatable 3D globe own the top half of the screen. Friends' locations appear as pins/markers on the globe. The globe's illumination tracks the real subsolar point, so the half of Earth in daylight right now is actually lit and the other half is dark. Style is minimal/whimsical: land rendered as dots, hex grid, or honeycomb — not photoreal textures. User can spin it freely in any axis with touch / drag.

**Library candidates (in order of "closest to the described aesthetic"):**

- **`cobe`** — tiny (~20 KB), WebGL-based, _dotted_ globe. This is the exact look the user is describing. It's what powers the globes on Stripe, Linear, Vercel marketing pages. Supports markers, auto-rotation, pointer-driven spin, custom base/marker/glow colors. The easiest way to hit the visual target. Downside: less feature-rich than the three.js-based options; bending it to show per-marker hover/popups takes custom work on top of the canvas.
- **`react-globe.gl` / `globe.gl`** (Vasco Asturiano) — React wrapper around three.js. Supports textured globes, hex-bin polygons (the "honeycomb" look), arcs, rings, custom HTML labels per marker, bump mapping for terrain. Much more flexible, bigger bundle (~500 KB with three.js). `hexPolygonsData` mode renders countries as honeycomb patterns — matches the user's mention of "honeycomb shapes for land".
- **`three-globe`** — plain three.js, no React wrapper. Most control, most work.
- **Roll our own with `three.js` + a single sphere + a custom fragment shader.** Most flexible for the whimsical aesthetic but is a real project.

**Shortlist recommendation:** prototype with `cobe` first (fastest path to the "dotted" look + already handles drag-to-rotate), fall back to `react-globe.gl` with `hexPolygonsData` if we need richer markers/interactions.

**Day/night illumination math:**

- Compute the **subsolar point** — the (lat, lon) on Earth where the sun is directly overhead right now.
  - Solar declination ≈ `-23.44° × cos(360°/365 × (dayOfYear + 10))` (approximation; accurate to within ~0.5°).
  - Subsolar longitude = `-15° × (UTC_hours - 12 + equationOfTime/60)`.
  - Drop-in library: **`suncalc`** (small, MIT, gives sun position & times from date+lat+lon; we only need the global subsolar point, which we can derive from its functions).
- In a shader: `lit = smoothstep(-0.1, 0.1, dot(surfaceNormal, sunDirection))` — gives a soft terminator line.
- For `cobe`: it already supports a `dark` parameter per-pixel via its internal shader; we'd need to fork or use its `onRender` callback to tilt/phase the globe so the lit side matches the current subsolar point, rather than true illumination. Worth checking whether cobe's latest API exposes sun direction directly (it did not at the time of writing).
- For `react-globe.gl`: swap the globe texture for NASA's **Blue Marble** (day) and **Black Marble** (night) and blend between them in a shader based on `dot(normal, sunDir)`. There's a known community example that does exactly this ("real-time day/night globe") — worth searching their examples gallery.

**Rendering friends as markers:**

- Each friend's `timezone` maps to a representative **lat/lon**. Our current `TIMEZONE_DATA` doesn't carry coordinates, but the moment-timezone source (`docs/latest.json`) does — regenerate `timezones.ts` to include `lat`/`lon` per zone. Alternatively, pull from `@vvo/tzdb` which ships coords directly.
- Marker style: small glowing dot + a subtle pulse animation, with name + local time on hover/tap. Color the marker by time-of-day (see feature #3 below) so the globe doubles as an overview.

**Interaction:**

- Drag to rotate (any axis). `cobe` supports this via pointer events out of the box; for three.js-based options, `OrbitControls` is the standard.
- Tap a marker → open the friend's detail card below (or bottom sheet).
- Gentle auto-rotate when idle (pauses on interaction).
- Pinch to zoom (nice-to-have; cobe doesn't do this by default, three.js does).

**Trade-offs / watch-outs:**

- Bundle size: `cobe` is ~20 KB, `react-globe.gl` + `three` is ~500 KB+. Lazy-load the globe chunk so first paint isn't blocked.
- Battery / perf on older phones — cap framerate (`requestAnimationFrame` + skip every other frame, or cap to 30 fps). `cobe`'s phi-based rendering is already cheap.
- iOS WebGL context loss on background → foreground — handle `webglcontextlost` to re-init gracefully.
- Accessibility: a 3D globe isn't keyboard/screen-reader-friendly by default. Keep the existing list view reachable and provide keyboard nav for markers (arrow keys cycle friends).
- The dotted/honeycomb aesthetic reads well on dark backgrounds — may push the whole app toward dark mode or a dark-themed header area.

**Inspiration to pull from:**

- Stripe's hero globe (the canonical "cobe" look)
- GitHub's homepage globe (three.js, dotted contributions)
- Linear's changelog globe
- Dribbble: search "whimsical globe", "dotted earth", "hex globe"
- The user's `docs/initial_inspo.jpg` — re-check it against the new vision

---

### 2. Whimsical, not-AI-slop friends list

**The vision.** The current list is a clean but generic iOS-style card stack — looks like every template-driven app on the web. v2 should feel hand-crafted and whimsical: playful typography, unexpected micro-interactions, illustrations or icons that have personality, a visual identity that couldn't have been generated by a stock design system.

**What "whimsical" could mean concretely:**

- **Custom display type** (e.g., _Fraunces_, _Redaction_, _Sentient_, _PP Editorial New_, _Migra_) paired with a neutral body sans-serif. A display serif alone can carry a lot of the whimsy.
- **Illustrative day/night glyphs** per card — hand-drawn sun, moon, crescent, sunrise scene — rather than lucide icons. Sources: custom SVGs, or packs like _Flaticon editorial set_, _Noun Project hand-drawn_, or Figma's _Humaaans_/illustration kits.
- **Spring-physics animations** on add/remove/reorder (`framer-motion` + `Reorder` or `motion`'s layout animations). Cards should _feel_ alive — slight overshoot on add, squishy delete.
- **Lottie** animations for zero-state (e.g., a sleepy moon, spinning earth).
- **Textural backgrounds**: subtle paper grain, dotted noise, or gradient meshes behind the cards — not flat white.
- **Time-of-day sky** as the card background (see feature #3 — these two features fuse naturally).
- **Tactile feedback**: haptic on long-press (iOS: `navigator.vibrate([10])`; proper haptics only in native wrap).
- **A mascot** — optional, but one recurring character (a little globe with eyes? a sleepy cat? a moon?) that shows up in empty states, error toasts, install prompt. This is the anti-AI-slop move: stock design systems don't have characters.

**UI inspiration that reads as "whimsical but professional":**

- **Mercury Weather** (iOS) — hand-illustrated, painterly
- **Structured** (daily planner) — rounded, playful, Pro
- **Things 3** — restraint + personality, not pure whimsy
- **Arc Browser** — spatial and surprising
- **Artifact** (RIP) — editorial typography done well
- **Raycast** — dense but delightful micro-interactions
- **Bear** / **Day One** — editorial display type

**Tech to make it possible:**

- **`framer-motion`** — layout animations, drag, gesture, spring transitions. Near-standard for React animation.
- **`@formkit/auto-animate`** — one-line list animations; simpler than framer-motion for basic cases.
- **`lottie-react`** — play Lottie JSON animations.
- **`@vercel/fonts` / `next/font` pattern** with self-hosted woff2 — don't use Google Fonts CDN for display fonts (perf + privacy).
- **`react-spring`** — alternative to framer-motion, physics-first.

**Watch-outs:**

- Whimsy is a fine line — easy to tip into cluttered or twee. Rule of thumb: _one_ whimsical element per screen carries the tone; three competes with itself.
- Custom fonts add weight — subset to the glyphs used (English + flag emoji fallback).
- Animations must be interruptible and respect `prefers-reduced-motion`.
- The current `native-button` press effect (scale 0.95) is good; keep it, extend rather than replace.

**Design artifacts to produce before coding:**

- Mood board (Figma / Mobbin / Dribbble shots pinned)
- One hero card mock, shown at 3 different local times (morning / afternoon / night) to prove the time-of-day treatment
- Empty state illustration
- Choose display + body typefaces, commit to both

---

### 3. At-a-glance time-of-day visualization

**The vision.** Without reading the numeric time, the user should be able to glance at a friend's card and instantly know "it's afternoon for them" vs "it's 2 AM, don't call". Convey this via color/gradient/visual metaphor — not just the existing small text label.

**Implementation approaches (pick one or layer them):**

**a) Sky-gradient card background** — the card's background is a gradient that matches the color of the sky at that friend's local time. Hour → color:

- 00:00–04:00 deep indigo / navy (dead of night)
- 04:00–06:00 soft purple → peach (pre-dawn)
- 06:00–08:00 warm peach / apricot (sunrise)
- 08:00–11:00 light blue (morning)
- 11:00–14:00 bright azure (midday)
- 14:00–17:00 softer blue → amber (afternoon)
- 17:00–19:30 orange / coral (sunset)
- 19:30–21:00 rose → violet (dusk)
- 21:00–24:00 deep blue → indigo (night)

Use a curated palette (not interpolated HSL — those look sickly). Reference: **open-color**, **Refactoring UI** palettes, **Radix Colors**, or photograph-derived gradients from `uiGradients` / `Coolors`.

Interpolate between the anchor colors so the card _slowly changes through the day_, not in stepped jumps. Library: `culori` or `chroma-js` for color interpolation in perceptual spaces (Oklab/Oklch — much better than RGB lerp).

**b) A thin "day strip" per card** — a 24-hour horizontal bar at the bottom of each card, colored by the sky-gradient, with a marker at the friend's current hour. Shows their _whole day_ at once. Pairs naturally with the meeting-planner feature.

**c) Solar arc indicator** — a small arc/circle icon showing the sun's position across the sky for that friend, like a sundial. Whimsical, compact, doesn't change the card's overall look.

**d) Emoji-of-the-hour** — a giant hand-picked emoji per time bucket (🌅 🌤️ ☀️ 🌆 🌙 💤). Cheap and whimsical, but leans cartoon.

**Recommendation:** (a) + (c) together. Sky gradient as card background for ambient feel, solar-arc icon as a precise indicator. Layered, they make the card work both at-a-glance and up-close.

**Color-accessibility notes:**

- Gradient backgrounds must keep text AA-contrast. Either darken the overlay for text areas, or use a translucent "glass" layer behind the text.
- Offer a "high contrast" / "flat" mode for users who find gradients busy.
- Don't convey information by color _alone_ — keep the text label ("Afternoon") so colorblind users aren't left out.

**Smooth transitions:**

- Recompute the color every minute (not every second) — hour transitions are gradual.
- Use `transition: background 2s ease` so you see the color crossfade slowly as hours tick over.

**Tech:**

- `culori` for Oklch interpolation
- CSS custom properties per card (`--sky-top`, `--sky-bottom`) + `linear-gradient(var(--sky-top), var(--sky-bottom))`
- Could also derive from real sun elevation (via `suncalc` + friend's lat/lon) for precision — e.g., a card at a friend's sunrise actually looks like sunrise regardless of the calendar hour. This is the premium version; start with hour-based.

---

### 4. Actually-good city / timezone search

**The vision.** The current substring search over pre-lowercased `searchTerms` feels clunky — missed fuzzy matches, no typo tolerance, no city-level precision beyond what's hard-coded in `timezones.ts`. v2 should let the user type _any_ city ("Reykjavik", "Ushuaia", "Male", "Dhaka") and get the right timezone, ideally with a country flag and current offset previewed in the dropdown.

**Data options (most restrictive → most flexible):**

**a) Keep it local, upgrade the dataset.** Replace the hand-curated `timezones.ts` with **`@vvo/tzdb`** — maintained, ships city/country/lat/lon + alternative names per IANA zone, ~200 KB gzipped. Covers all IANA zones and their major cities with well-known aliases. Enough for 95% of users without a network round-trip.

**b) Add a full city database.** Use **GeoNames** (`cities1000.txt` = all cities ≥1000 people, ~200 K entries, ~10 MB uncompressed, ~2 MB gzipped). Each city has (lat, lon, country, pop, timezone). Ship a pre-filtered subset (e.g., cities ≥15 K population = `cities15000`, ~30 K entries, much smaller). Search that client-side. No network, works offline.

**c) Hybrid: local dataset + remote geocoding fallback.** Local handles common cases; when the user types something we don't have, fall back to a geocoding API:

- **Nominatim** (OpenStreetMap) — free, rate-limited, no API key. Returns lat/lon.
- **Mapbox Geocoding** — free tier, needs key.
- **Google Places Autocomplete** — best UX, paid.

Pair geocoding with a lat/lon → IANA timezone lookup:

- Browser: **`tz-lookup`** (Gustav Winsnes' version) — ~1 MB, all-JS, offline.
- Alternatively Google's Time Zone API (paid, one call per lookup).

**d) Full API mode.** Delegate entirely to an Autocomplete API. Simplest UX but network-dependent and violates the app's offline-first PWA posture.

**Recommendation:** start with **(a) `@vvo/tzdb`** for the list + **(b) GeoNames cities15000** for free-text search, all bundled. Add remote geocoding later only if users report misses.

**Search algorithm upgrades:**

- **Fuzzy matching / typo tolerance**: `fuse.js` (popular, feature-rich, ~15 KB) or `uFuzzy` (smaller, faster, by leeoniya). Pick `uFuzzy` for performance on a 30K-city list.
- **Weight the fields**: city name 3x > country 2x > region 1x. `fuse.js` supports this natively.
- **Rank by population** as a tie-breaker — "Paris" should return Paris, France before Paris, Texas.
- **Pre-index on load**, not per keystroke. For 30K entries build a trigram or n-gram index once; query is sub-millisecond.
- **Debounce** input at ~80 ms so we don't thrash on every character.

**UI upgrades for the search box:**

- Show country flag + IANA zone + current offset (`UTC+5:30`) + current local time in each result row — the user gets a preview before selecting.
- Recent picks float to the top (`localStorage`-backed recents).
- Keyboard navigation (arrow keys + enter), especially on desktop.
- Highlight matched substrings in the results.
- "Use my current location" button (uses `navigator.geolocation` → reverse-geocode → timezone).
- "Detect timezone from browser" quick option (`Intl.DateTimeFormat().resolvedOptions().timeZone`).

**Relevant libraries (round-up):**

- `@vvo/tzdb` — curated IANA + cities + aliases (~200 KB gzipped)
- `geonames-cities` / download direct from geonames.org
- `tz-lookup` — lat/lon → IANA, browser-safe
- `fuse.js` — fuzzy search, weighted
- `uFuzzy` — faster fuzzy search
- `flexsearch` — full-text index, also fast
- `minisearch` — Lunr-like but smaller
- `suncalc` — reused from feature #1 for solar calculations
- `Intl.supportedValuesOf('timeZone')` — native browser list of IANA zones, no library needed for the baseline

**Watch-outs:**

- Bundle size: a full city database inflates the app. Lazy-load it only when the search modal opens (dynamic import). Consider a service-worker cache so it's fetched once, reused forever.
- Keep the current `TIMEZONE_DATA` export as a thin adapter during migration so we don't have to update every consumer at once.
- Some "cities" span multiple timezones (e.g., points in Russia). Use the most-populous or most-common zone for the city.
- License: GeoNames is CC-BY 4.0, requires attribution. `@vvo/tzdb` is MIT. Check before shipping.

---

These are prerequisites for most feature work and should probably land before feature additions. See `KNOWN_ISSUES.md` for details.

- [ ] Correct half/quarter-hour offset display (IST, NPT, ACST, NST…)
- [ ] Edit-friend pre-select bug (`searchTimezones("")` slice)
- [ ] Extract shared types into `src/types.ts`
- [ ] Delete `SettingsPanel.tsx`, unused `showSettings` prop
- [ ] Consolidate manifests (`public/manifest.json` vs `vite.config.ts`)
- [ ] Error boundary + graceful `localStorage`-unavailable handling

## Feature ideas

### Meeting planner / overlap finder

The single biggest thing competitors (worldtimebuddy, spacetime.am) have that this app doesn't. Given N friends, show a horizontal strip of hours with each person's local time, colored by workday / sleeping / night, so the user can eyeball "when are we all awake?".

**Trade-off**: non-trivial UI, changes the portrait-first layout assumption (may need a dedicated landscape/desktop view). Could also be a second route `/overlap`.

### Reorder / favorite / pin friends

Currently sorted alphabetically. Users almost certainly want to pin their partner / team to the top. Options:

- Drag-to-reorder (mobile-friendly: `framer-motion` Reorder component)
- Single "pin" flag per friend, pinned items at top then alphabetical
- Manual order stored as an `order` int on each friend

Pin is simplest, drag-to-reorder is nicest.

### Groups / tags

Tag friends as "family", "work", "gaming group"; filter by tag. Overlaps with the meeting planner idea (planner per tag).

### Search / filter within the list

No search bar on the home screen today. Trivial to add if the list grows past ~10 entries.

### Timezone DST awareness

Show "DST active" / "DST ends in 3 weeks" hints for regions that observe it, because it frequently surprises users.

### Working hours per friend

Let the user set each friend's working hours (default 9–17) and dim the card when they're off-hours. Pairs well with day/night icon.

### Sharing

- Deep link: `?add=America/Tokyo&name=Akira` — opens the app with the modal prefilled.
- Export/import JSON — manual backup since there's no cloud sync.
- "Share this view" screenshot — rendered to a PNG.

### Cloud sync (optional)

Requires a backend. Options: Supabase (easy), Cloudflare Workers + KV (minimal), or keep zero-backend and use a sync service like `rxdb` + a user-provided endpoint. Most users probably don't need this; phone-only is fine.

### Calendar integration

Pull events from Google Calendar and overlay them on the friend list ("Akira has a meeting in 30 min"). Big feature, auth surface, probably v3.

### Widgets / home-screen complications

- iOS home screen widget via Shortcut + bookmarklet (limited)
- Android quick tile (limited; PWAs can't do this cleanly yet)
- macOS menu bar via a thin Electron/Tauri wrapper — probably out of scope

### Dark mode

Currently light-only. Tailwind's `dark:` variant + a `prefers-color-scheme` default + a manual toggle in Settings. Touches every color class.

### Better empty / first-run experience

- Auto-detect user's OS locale friends? (no signal for this)
- Pre-seed with the user's own timezone as a "home" entry they can't delete.
- Walk-through tour for first-time users.

### Reverse display: "it's 3pm my time, what time is it for everyone?"

The app currently shows _current_ time only. A small scrub bar to preview "if I start a call at 4pm my time, what time is it for them?" would be high-utility for the meeting use-case.

### Notifications

"Reminder: Akira's birthday" / "Akira's workday ends in 15 min" — requires `Notification` API + a background sync registration. Heavy for what it adds, defer.

## Non-feature improvements

### Developer experience

- Add **Vitest** + component tests for `searchTimezones`, offset math, day/night boundaries.
- Add **Prettier** and normalize tabs vs spaces.
- Wire **CI** (GitHub Actions) for lint + typecheck + build.
- Consider **`@types/jest`-style timezone fixtures** to test around DST boundaries (notoriously flaky).

### Performance

- Split `timezones.ts` (~100 KB minified) into a lazy-loaded chunk — only needed when the modal opens.
- Memoize per-friend computations (offset, dayNight, timeOfDay) so only the `time` string re-renders each second.
- Move the 1-second tick into a leaf component (e.g., each card subscribes to a shared context) to avoid re-rendering the whole tree.

### Accessibility

- Tap targets are OK but the toggles use custom CSS; audit with screen readers.
- Body-scroll lock + `user-select: none` hurts a11y — reconsider.
- Contrast on `#075985` + white is fine, but check `text-gray-400` / `text-gray-500` usage in cards.

### Architecture

- Consider **Zustand** or `useReducer` for the friend list + settings — props drilling through `Home` → `FriendModal` is getting long (15+ props).
- Or push modal state into a URL param (`?edit=<id>`) so the back button closes it. Nice for mobile UX.
- Extract time formatting into `src/utils/time.ts` — currently sprinkled across `Home.tsx`.

### Internationalization

All user-facing strings are English-only. If localization matters, start with `react-intl` or `@lingui/core`. Timezone display names via `Intl.DateTimeFormat(lang, { timeZoneName: 'long' })` would replace the hand-curated `displayName`s.

## Open questions to ask the user before v2 scoping

1. Is TimeTogether staying phone-first, or should it grow a proper desktop layout?
2. Is cloud sync a goal, or intentionally kept local-only?
3. How important is the meeting-planner feature vs polish on the existing list?
4. Any plans to monetize / publish to app stores? (If yes, Capacitor wrap may be easier than pure PWA.)
5. Should the `TIMEZONE_DATA` be regenerated on a v2 branch (newer moment-timezone → 2025 DST rules)?
