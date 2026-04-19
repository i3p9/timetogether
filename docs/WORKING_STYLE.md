# Working Style & v2 Lodestars

> Notes for Claude (and future contributors) on how the user prefers to collaborate and the non-negotiable aesthetic/technical principles behind v2. These are guardrails — use them to make judgment calls without pausing to ask.

## How we work together

### Plan and research before coding

For any non-trivial feature, the user wants planning artifacts written *before* a single file is edited. The pattern on this project:

1. Architecture snapshot of current state
2. Known-issues / tech-debt audit
3. Roadmap with researched options and tradeoffs
4. Phased implementation plan
5. Living progress tracker with a decision log

If the user says **"documentation and research only for now"** or **"go nuts"**, that's explicit planning mode — stay there until they signal otherwise. Docs are also the handoff medium across sessions (the user resets tokens between planning and implementing), so treat `docs/PROGRESS.md` as the entry point when resuming.

### Recommend with tradeoffs, don't ask blank questions

When a decision is needed, present it inline in this shape:

> *Recommend: X. Because Y. Rules out / tradeoff: Z.*

The user will override if they disagree; otherwise they accept the package. On the v2 pre-flight, six decisions were resolved this way in one reply (desktop layout, dark mode, bundle budget, offline-strict, Vitest, analytics) with a single "your defaults are great." A blank six-question survey would have been friction.

Reserve open-ended asks for things genuinely outside your judgment — personal taste, business priorities, scope calls only the user can make.

### Short, direct communication

- No trailing "summary of what I just did" — the diff is the summary.
- State results and decisions directly; don't narrate deliberation.
- Match response length to the task. A decision question gets a paragraph, not headers and sections.

## v2 lodestars

These are the principles behind the pre-flight decisions in `PROGRESS.md`. When a new choice comes up mid-build, check it against these rather than re-litigating.

### Whimsical, not AI-slop

The design identity is the single most important thing that separates v2 from v1. "Whimsical" means hand-crafted, with personality — custom display type, illustrative touches, spring-physics micro-interactions, optional mascot, textural backgrounds. "Not AI-slop" means: if a choice looks like it could have come from a stock design system or a Tailwind UI template, it's wrong.

Rule of thumb: *one* whimsical element per screen carries the tone; three compete and tip into twee.

### Dark-first

Dark mode is the primary theme. The dotted/honeycomb globe and editorial typography both read better on dark. Light mode is a future add-on, not parallel work. When picking palettes, components, or illustration styles — design them against a dark base.

### Offline-strict PWA

No required network, ever. All data ships bundled (`@vvo/tzdb` + GeoNames 15K for cities). Ruling out Nominatim / Google Places / any geocoding API is deliberate. If a feature idea needs the network, it either gets redesigned to work offline or gets deferred to v3.

### Local-only — no backend, no accounts, no telemetry

Everything persists in `localStorage`. No cloud sync, no analytics in v2. Preserves the "install it and forget it" PWA posture. Revisit post-ship if it matters.

### Bundle budget: ≤250 KB gzipped for first paint

Forces correct architecture — the globe and city DB *must* be lazy-loaded, never in the initial route. If a library doesn't fit the budget, find a smaller one or lazy-load it.

### Phased `v2` branch, not trunk-based with flags

`v2` branches off `main`; each of the seven implementation phases is one PR against `v2`. `main` stays shippable on v1 until the whole thing merges at the end. No feature flags for a two-route app.

### Keep v1 reachable during the transition

Until the v2 → main merge, users should still be able to run v1. Don't delete v1 code paths until their v2 replacement is working end-to-end.

## What to skip

- Re-deriving any of the above from the codebase — it's written down, trust the docs.
- Asking for confirmation on decisions already in `PROGRESS.md`'s decision log.
- Adding features the user didn't ask for "while you're in there." v2 scope is what's in `IMPLEMENTATION.md`; new scope is a conversation.
- Analytics, telemetry, auth, cloud sync, native wraps, i18n — all out of scope for v2.
