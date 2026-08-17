# LAYAA — "Session 001"

One-page site for Layaa, a creative content company. Brand idea: **find your rhythm**.

Full design spec: `docs/superpowers/specs/2026-08-16-layaa-design.md`.

## Commands

```bash
npm run dev      # Turbopack dev server on :3000
npm run build    # production build (must pass before any deploy)
npm start        # serve the production build
npm run lint     # eslint — currently zero errors, keep it that way
npx tsc --noEmit # typecheck
```

Do QA against `npm run build && npm start`, not `npm run dev`. Screenshots and
other artefacts written inside the project tree put the dev server into a Fast
Refresh loop and make every performance number meaningless. `.playwright-mcp/`
and `qa/` are gitignored for that reason.

## The central idea

The site runs on **one clock at 104 BPM** (`src/lib/clock.ts`), a single `rAF`
loop that writes two custom properties on `:root`:

- `--env` — 1 at each beat onset, decaying to 0
- `--phase` — 0 → 1 across the current bar

**Every duration in the stylesheets is written as `calc(var(--beat-ms) * Nms)`.**
Changing `--beat-ms` therefore re-times the entire page in one assignment — that
is what makes the tap-tempo finale work, and it is the reason not to hard-code a
duration anywhere.

Only write a `:root` variable the stylesheets actually read. `--swell`,
`--env-bar` and `--step` were once written 60×/second and consumed by nothing;
each write invalidates style for every element referencing it.

## Motion hierarchy — the rule the whole site follows

| Tier | What | Timing |
|---|---|---|
| 1 · Pulse | transport LEDs, step sequencer, waves, cursor ring | continuous, clock-driven |
| 2 · Entrance | section and line reveals | scroll **arms** them; they fire on the next 1/8 note (`useQuantizedReveal`) |
| 3 · Scrub | ticker drift, splice strips | continuous with scroll (GSAP ScrollTrigger). **Never quantized** — quantized scrubbing reads as broken |
| 4 · Response | hover, press, focus | immediate, `var(--resp)` = 90ms. **Never quantized** — input latency reads as a bug |

`prefers-reduced-motion` collapses tiers 1–3 to their resting state and leaves
tier 4 intact. Verified: clock frozen, all 38 reveal targets visible, canvases
draw one static frame.

Motion must not cause layout. An early version breathed the display font's
`wdth` axis every frame, which reflowed the headline and resized the canvas next
to it on every frame. Animate transforms and opacity; if you want the type to
move, move the letters with `transform`.

## Architecture

```
src/lib/
  clock.ts      the single rAF loop, tap tempo, onNextDivision quantizer
  audio.ts      opt-in click track, fully synthesized (no audio files ship)
  hooks.ts      useTick / useQuantizedReveal / useCanvas / useInView / media queries
  generate.ts   seeded PRNG → spectrograms. All project artwork is generated
  content.ts    every string and data row on the site
  palette.ts    hex values, so canvas and CSS agree
src/components/
  Runtime.tsx        context: bpm, sound, reducedMotion. Owns clock lifecycle
  TransportRail.tsx  the nav, as a tape transport
  Splice.tsx         the scrubbed leader strip between sections
  sections/          one component + one CSS module each
  viz/               Oscilloscope, PhaseMachine, Spectrogram (canvas 2D)
```

Component styling is CSS Modules. `globals.css` holds only tokens, type roles,
and the handful of genuinely shared utilities (`.rail`, `.layer`,
`.section-head`, `[data-arm]`).

**No Three.js, no image assets, no icon library.** Every visual is type, CSS, or
2D canvas. The whole page is 4 fonts + 2 CSS files + 6 JS chunks.

## Design constraints

Colour is two inks and their overprint: petrol ground `#0b2a2f`, brand amber
`#ffb23f`, audience pink `#ff5fa2`, and `#ff4d2e` which appears **only** at
phase-lock. Sections alternate polarity (petrol ↔ chalk `#e4e9e4`).

Small type and graphics use `--accent` / `--brand-ink`, not the raw colour
tokens: those resolve to deeper variants on the chalk ground, because vermilion
on chalk is 2.7:1 and amber on chalk is 1.5:1. Contrast was checked numerically,
not by eye.

Type: **Archivo** (display, variable width) for the brand voice, **Newsreader
italic** for the audience voice, **JetBrains Mono** for machine legends. The two
voices are typeset differently on purpose — it is a system, not decoration.

The hero's `RHYTHM` is set at `18.6vw` because the word measures 5.164em at
`wdth 118`; that lands its last stem on the right edge of the viewport. If the
face, weight or tracking changes, re-measure rather than nudging the number.

Rejected on purpose, do not reintroduce: centred gradient hero, three-card rows,
glassmorphism, stock or placeholder imagery, fade-in-on-scroll as the default
reveal, an image panel that chases the cursor.

## The transport rail

Fixed, in `mix-blend-mode: difference`, so it inverts itself against every
polarity flip with no JavaScript. A `.scrim` behind it carries the colour of
whatever is currently underneath (found via `elementFromPoint` against
`[data-surface]`, throttled to every 24px of scroll) — so it is invisible almost
always, and gives the blended text a known ground when a heading passes under.

Lighthouse reports the rail as a 1.22:1 contrast failure. That is a false
positive: axe-core does not evaluate `mix-blend-mode`. The rendered contrast is
14.5:1 on chalk and 11.0:1 on petrol.

## Sound

Off by default, and it must stay that way. No `AudioContext` is constructed
until the visitor presses the transport's Click control. `enable()` returns
`false` rather than throwing if the browser refuses, and the toggle then reads
"Click / blocked" instead of claiming to be on.

Under `prefers-reduced-motion` the clock normally stops. If the visitor turns
the click track on, the clock keeps running with `setVisuals(false)`, so they
get the beat without the page starting to move.

The click is triggered from the same tick that drives the visuals, so audio and
animation cannot drift apart.

## Placeholder content

Everything in `src/lib/content.ts` is invented, plus the founding year in
`CountIn.tsx` and the session sheet in `Tempo.tsx`. Specifically: founding date
and location, team size, the London/Lisbon offices, all five case studies
(Orbit Athletic, Kiln & Co, Meridian, Paloma Records, Northbound) with their
metrics, `hello@layaa.studio`, the social links, and the 2027 availability line.
Service names and descriptions are plausible but not confirmed. Replace with
real Layaa information before this goes anywhere public.
