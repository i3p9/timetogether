# TimeTogether (tz-buddy) — Architecture

> Context for Claude when working on v2. Point-in-time snapshot as of v1 `main` (commits through `51a385f`). Verify against current code before acting on anything here.

## What the app is

A portrait-first mobile **PWA** that lets a user track the current time in multiple timezones (one entry per friend / family / colleague / place). Everything runs client-side — no backend, no accounts, no network calls. State persists in `localStorage`.

Package name is `time-together` (package.json), user-facing name is **TimeTogether**, repo/folder is `tz-buddy`.

## Tech stack

- **React 19** + **TypeScript 5.7** + **Vite 6**
- **React Router 7** (`BrowserRouter`) — two routes only: `/` and `/settings`
- **Tailwind CSS 4** (via `@tailwindcss/postcss`) + hand-written iOS-style CSS in `src/App.css`
- **vite-plugin-pwa** with Workbox — `registerType: "prompt"`, manifest defined inline in `vite.config.ts`
- **lucide-react** for icons
- No state library (plain `useState`), no data fetching library, no test framework

Scripts: `pnpm dev`, `pnpm build` (runs `tsc -b && vite build`), `pnpm lint`, `pnpm preview`. `.nvmrc` pins Node version.

## File map

```
src/
├── App.tsx                 # Router + global settings state + settings persistence
├── main.tsx                # React root
├── App.css                 # iOS-style globals, viewport height hacks, modal animations
├── index.css               # (minimal)
├── storage.ts              # localStorage wrapper (friends + settings). Single instance `storage`.
├── timezones.ts            # ~5100 lines. TIMEZONE_DATA array + searchTimezones() + getUniqueTimezones()
├── generateTimezones.ts    # Build-time script that produced timezones.ts from moment-timezone data
├── PWABadge.tsx/.css       # "New version available" toast (virtual:pwa-register/react)
├── pages/
│   ├── Home.tsx            # Main screen. Owns friends state + time tick + modal state
│   └── Settings.tsx        # /settings route. 24h toggle + install instructions + about
├── components/
│   ├── TimeDisplay.tsx     # Top header on Home — user's current time + settings gear
│   ├── FriendsList.tsx     # Scrollable list of friend cards + long-press context menu
│   ├── FriendModal.tsx     # Add/edit modal (bottom-sheet on mobile, centered on desktop)
│   ├── ContextMenu.tsx     # Edit/Delete popover for long-press on a friend card
│   ├── SettingsPanel.tsx   # DEAD CODE — inline settings panel, no longer used (replaced by /settings page)
│   ├── InstallPrompt.tsx   # A2HS prompt (beforeinstallprompt + iOS-Safari-specific copy)
│   └── OrientationPrompt.tsx # Nag on desktop or mobile-landscape to use mobile portrait
├── utils/
│   ├── countryFlags.ts     # Country name/code → flag emoji. Also re-exports getCountryForTimezone()
│   └── dayNight.ts         # getDayOrNight(date, tz) and getTimeOfDayDetailed(date, tz)
├── hooks/                  # EMPTY directory, reserved but unused
└── assets/                 # (react logo etc.)

docs/                       # This folder — architecture, known issues, v2 roadmap
public/                     # Icons (android/, ios/, windows11/) + manifest.json
index.html                  # PWA meta tags, apple-touch-icon links
vite.config.ts              # VitePWA config — manifest is defined here (NOT in public/manifest.json)
```

**Note on `public/manifest.json` vs `vite.config.ts`**: both define a web app manifest. The VitePWA plugin generates one from `vite.config.ts` at build time; the static `public/manifest.json` is a holdover and may drift (e.g., v1 `vite.config.ts` ships only android icons + `ios/180.png`, while `public/manifest.json` lists many more sizes). `index.html` links `/manifest.json` explicitly, so the *static* file is what browsers actually fetch — but `vite-plugin-pwa` may also inject its own `<link>`. Consolidate in v2.

## Data model

Defined (duplicated) across `App.tsx`, `Home.tsx`, `storage.ts`, `FriendModal.tsx`, `FriendsList.tsx`:

```ts
interface Friend {
  id: string;                // Date.now().toString()
  name: string;
  timezone: string;          // IANA ID, e.g. "America/New_York"
  timezoneDisplay: string;   // e.g. "New York, NY"
  customLocation?: string;   // Overrides timezoneDisplay in the list
  addedAt: Date;
}

interface Settings {
  is24HourFormat: boolean;   // Only setting
}

interface TimezoneData {
  id: string;                // IANA ID — NOT unique across TIMEZONE_DATA (see below)
  city: string;
  region: string;            // State / province / country subdivision
  country: string;           // Country name OR 2-letter code — inconsistent
  searchTerms: string[];
  displayName: string;       // e.g. "Tokyo, Japan"
}
```

## Persistence

`src/storage.ts` — class with four methods on a singleton `storage`:

- `saveFriends` / `loadFriends` — `time-together-friends`
- `saveSettings` / `loadSettings` — `time-together-settings`
- `clearAll`

Backward-compat in `loadFriends`: if `timezoneDisplay` is missing, falls back to `f.timezone.replace('_', ' ')`. Dates are rehydrated via `new Date(f.addedAt)`.

Other `localStorage` keys scattered across components (not through `storage.ts`):
- `time-together-install-dismissed` (InstallPrompt — 24h cooldown)
- `time-together-orientation-dismissed` (OrientationPrompt — 1h cooldown)

## Data flow

```
App.tsx
 ├── loads Settings from storage once on mount, saves on every change
 ├── /       → HomePage(settings)
 └── /settings → SettingsPage(settings, onSettingsChange)

HomePage
 ├── useState: currentTime (1s interval), friends, modal state, timezone search, etc.
 ├── Loads friends from storage on mount, saves on change (gated by isInitialized to avoid wiping on first render)
 ├── formatTime()   — uses Intl.DateTimeFormat, returns [time, ampm?]
 ├── getTimeOfDay() — returns [label, color] based on hour bucket
 ├── Renders <TimeDisplay/>, <FriendsList/>, <FriendModal/>, <InstallPrompt/>
 └── Sets --vh CSS var on resize/orientationchange (iOS Safari fallback)

FriendsList
 ├── Sorts friends alphabetically by name (immutable copy)
 ├── Long-press (600ms) → <ContextMenu/> with Edit/Delete
 ├── Renders day/night icon (Sun/Moon) via getDayOrNight()
 └── Computes relative date ("Today" / "Tomorrow" / "Yesterday" / formatted) + integer-hour offset

FriendModal
 ├── Animated bottom sheet (mobile) / centered card (desktop ≥768px)
 ├── Timezone search: searchTimezones(query) — limits to first 10 results in dropdown
 └── Calls onSave → HomePage updates friends array
```

## Styling / CSS conventions

- Tailwind utilities are the default, via `@import 'tailwindcss'` in `App.css` (Tailwind 4 style).
- Custom classes in `App.css`: `native-button`, `native-scroll`, `ios-card`, `backdrop-blur`, `safe-area-top/bottom`, `long-press-active`, `long-press-card`, `context-menu`, `modal-backdrop-{enter,exit}`, `modal-content-{enter,exit}{,-desktop}`, `animate-slide-up`.
- Primary brand color: `#075985` (sky-800 / header) + sky-600 accents. Tailwind's `primary` palette in `tailwind.config.js` is defined but **not actually referenced** anywhere — components use `sky-*` / `cyan-*` directly.
- Body/html are **locked** (`position: fixed; overflow: hidden`) and `#root` is capped to `max-width: 480px`. The app is intentionally phone-sized even on desktop.
- `--vh` CSS var is computed in JS for old iOS Safari; modern fallback uses `100svh` / `100dvh`.
- Tabs vs 2-space indent: the components/pages use **tabs**, while `App.tsx`, `storage.ts`, `PWABadge.tsx` use **2 spaces**. Not worth "fixing" unless v2 introduces Prettier.

## PWA behavior

- Registration: `registerType: "prompt"` — user must accept the update toast (`PWABadge.tsx`).
- Dev PWA is enabled (`devOptions.enabled: true`) — service worker runs in `pnpm dev`.
- Install UX has three paths, all in `InstallPrompt.tsx`:
  1. Chrome/Edge/Android → `beforeinstallprompt` event, native install flow.
  2. iOS Safari → manual "Share → Add to Home Screen" instructions via `alert()`.
  3. Dev fallback (localhost / `192.168.*`) → show prompt after 2s regardless.
- Detects installed state via `display-mode: standalone` or `navigator.standalone` (iOS).
- Manifest: `orientation: portrait`, theme color `#075985`.

## Routing

Just two routes (`react-router-dom` v7). `PWABadge` and `OrientationPrompt` live outside `<Routes>` so they render on every page. `InstallPrompt` is only mounted on `HomePage`.

Settings is a full page, not a panel. `components/SettingsPanel.tsx` exists but is not imported anywhere — dead code.

## Time calculation details

- **Current time**: `new Date()` updated every 1 second via `setInterval` on `HomePage`.
- **Formatting**: `Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12 })`, then split into `[time, ampm]` using `formatToParts`.
- **Offset**: `FriendsList.getTimezoneOffset()` computes difference between user and friend by diffing `toLocaleString` round-trips, rounded to whole hours. **This loses 30/45-min offsets (IST +5:30, NPT +5:45, ACST +9:30). Fix in v2.**
- **Time-of-day buckets** (in `Home.tsx:getTimeOfDay`): 5–8 early morning (red), 8–12 morning (yellow), 12–17 afternoon (green), 17–21 evening (amber), 21–02 night (orange), 02–05 late night (red).
- **Day/night icon** (in `utils/dayNight.ts`): simple 6–18 = day, else night.

## Scripts on disk (unused at runtime)

- `test-search.js` — sanity check for `searchTimezones`
- `test-storage.js` — sanity check for `localStorage`
- `src/generateTimezones.ts` — one-time script to regenerate `timezones.ts` from moment-timezone input (`docs/latest.json` is the raw input it consumed)

## External references

- `docs/initial_inspo.jpg` — original design inspiration screenshot
- `docs/cobalt_dump.html` — HTML dump from a cobalt.tools thing (unrelated to the app, probably stray)
- `docs/latest.json` — moment-timezone data snapshot used by `generateTimezones.ts`
