# LAYAA — "SESSION 001" · Design Spec

**Date:** 2026-08-16
**Client:** Layaa — a creative content company.
**Positioning:** Layaa helps brands find the rhythm between them and the people they're talking to.
**Brand idea:** *find your rhythm*

---

## 1. Art directions explored

Three directions were developed and compared. Scoring: ●●● strong / ●● adequate / ● weak.

### A — "THE TRANSPORT" (the site is a session in a sequencer)

The page is a running session. A fixed transport rail carries a playhead, a bar/beat counter and a
BPM readout. Sections are regions on a timeline. Services are channel strips playing a step
sequencer. **Every animation on the page is quantized to one global beat clock, and the visitor can
change that clock's tempo.**

| Criterion | Score | Note |
|---|---|---|
| Originality | ●●● | The musicality is in the *behaviour*, not in decorative music notes. Almost nothing on the web quantizes its motion to a shared clock. |
| Brand relevance | ●●● | Literal embodiment of "the rhythm between brand and audience". |
| Animation potential | ●●● | Forces a coordinated motion hierarchy instead of scattered effects. |
| Typography | ●●● | Two voices → two typefaces. Variable width axis can be driven by the beat. |
| Memorability | ●●● | Tap a tempo; the whole site re-times to it. |
| Feasibility | ●●● | Canvas 2D + GSAP + rAF. No 3D, no image assets. |
| Mobile | ●●● | Tap-tempo is *better* on touch than with a mouse. |

### B — "INTERFERENCE" (the whole page skinned in moiré)

Two overlapping line systems drift in and out of phase across every surface; scroll controls phase.

| Criterion | Score | Note |
|---|---|---|
| Originality | ●●● | Visually arresting. |
| Brand relevance | ●● | Abstract; needs explaining. |
| Animation potential | ●● | Essentially one trick, repeated. |
| Typography | ● | The pattern fights the type; readability suffers. |
| Memorability | ●● | Striking but one-note. |
| Feasibility | ●● | Moiré aliases badly on retina and on mobile. |
| Mobile | ● | Fine-line interference at small scale is genuinely unpleasant, and a motion-sensitivity risk. |

### C — "THE GAP" (an oversized typographic score)

Pure editorial. Two columns as two voices, notated with bar lines. Near-monochrome, restrained motion.

| Criterion | Score | Note |
|---|---|---|
| Originality | ●● | Beautiful, but adjacent to a decade of Swiss-revival agency sites. |
| Brand relevance | ●●● | Strong. |
| Animation potential | ● | Deliberately quiet — conflicts with the brief's "highly animated". |
| Typography | ●●● | The best of the three. |
| Memorability | ●● | Elegant but soft-spoken. |
| Feasibility | ●●● | Trivial. |
| Mobile | ●●● | Excellent. |

### Decision

**A — "THE TRANSPORT"**, absorbing C's typographic discipline (bar-line grid, oversized display type,
colour restraint) and using B's phase/interference idea in exactly one place — the interactive
centrepiece — rather than as the page's skin.

---

## 2. Anti-default pass

Current AI-generated design clusters around three looks. The first palette drafted for this project
hit **all three**, so it was thrown out:

| Cluster | First draft | Revised |
|---|---|---|
| Warm cream + high-contrast serif + terracotta | bone `#EFE9DD` + vermilion `#FF3B14` | Light polarity is a **cool** chalk `#E4E9E4`; the ground is a saturated **petrol** hue, not a neutral. |
| Near-black + one acid accent | ink `#0C0B0A` + single vermilion | Ground is `#0B2A2F` — an unmistakable hue. **Two** inks (amber + fluoro pink), with a third colour that exists only at the lock moment. |
| Broadsheet: hairline rules, dense columns | editorial hairline system | Reference is an **equipment faceplate**, not a newspaper: panel surfaces, silkscreen legends, ruler ticks and bar lines. No dense multi-column body text anywhere. |

Additional rules held throughout: no centred gradient hero, no three-card row, no glass blobs, no
stock or placeholder imagery (all imagery is generated procedurally from a seeded PRNG), no
`fade-in-on-scroll` as the default reveal.

---

## 3. Token system

### Colour — "two inks and their overprint"

Derived from the brief: two voices, plus the colour they make when they finally align.

| Token | Value | Role |
|---|---|---|
| `--petrol` | `#0B2A2F` | Ground. Lacquered/anodised, not black. |
| `--petrol-raised` | `#10393F` | Raised faceplate panels. |
| `--chalk` | `#E4E9E4` | Light polarity + type on petrol. Cool, never cream. |
| `--brand` | `#FFB23F` | Ink A. The brand's voice. Amber signal-lamp. |
| `--audience` | `#FF5FA2` | Ink B. The audience's voice. Fluoro pink. |
| `--overprint` | `#FF4D2E` | Ink A × Ink B. **Only ever appears at phase-lock.** |
| `--legend` | `#7FA6A8` | Silkscreen legends, secondary type on petrol. |
| `--legend-dark` | `#5E706A` | Secondary type on chalk. |

Sections alternate polarity (petrol ↔ chalk). The transport rail sits above everything in
`mix-blend-mode: difference`, so it stays legible across every flip with no JS.

### Type — three voices

| Role | Face | Why |
|---|---|---|
| Display / brand voice | **Archivo** (variable, `wght 100–900`, `wdth 62–125`) | Needs a real *width* axis: the display type breathes on the beat. Industrial grotesque, not the AI-default serif. |
| Audience voice | **Newsreader** italic (variable) | The two voices are typeset differently on purpose — a system, not decoration. |
| Machine / click track | **JetBrains Mono** | Timecode, bar counters, panel legends, numbers. |

Scale contrast is extreme by design: display runs to `clamp(3.5rem, 15vw, 15rem)` against mono
legends at `0.6875rem` / `0.18em` tracking.

### Layout

A strict 12-column grid with **bar lines** — vertical rules every 4 columns, ticked like a ruler.
Display type deliberately hangs past the grid. Surfaces are hard-edged panels (`border-radius: 0`
except where a control genuinely reads as a knob).

---

## 4. Motion hierarchy (the core architectural idea)

One `rAF` loop drives everything. It publishes `--beat-ms` (and a per-frame `--pulse`) onto
`:root`. **Every CSS duration on the site is `calc(var(--beat-ms) * 1ms)`**, so changing one
variable re-times the entire page instantly.

| Tier | What | Timing rule |
|---|---|---|
| 1 · Pulse | LED strip, step sequencer, waveforms, width-axis breathing, cursor ring | Continuous, clock-driven. |
| 2 · Entrance | Section and line reveals | Scroll **arms** them; they fire on the next 1/8 note. Reveals land on the grid instead of wherever the scroll happened to be. |
| 3 · Scrub | Track drifts, pinned phase machine, parallax | Continuous with scroll. Never quantized — quantized scrubbing reads as broken. |
| 4 · Response | Hover, press, focus | Immediate (< 80 ms). Never quantized — input latency reads as a bug. |

`prefers-reduced-motion` collapses tiers 1–3 to final states and leaves tier 4 intact.

---

## 5. Sections

| # | Name | Polarity | Content |
|---|---|---|---|
| 00 | **COUNT IN** | chalk | Four-count intro, then `FIND / YOUR / RHYTHM` lands on beats. Live two-wave oscilloscope. Asymmetric, flush-left, hanging off the grid. |
| 01 | **TEMPO** | petrol | Two tracks scrolling at different speeds — brand (Archivo) and audience (Newsreader italic) — resolving into one locked line. Positioning copy. |
| 02 | **THE KIT** | chalk | Six services as channel strips, each with a 16-step pattern. All rows play the same clock, so the rack grooves. Hover/focus **solos** a strip. |
| 03 | **THE SET** | petrol | Selected work as a set list. No cards, no stock images — a procedurally generated spectrogram per project. |
| 04 | **IN PHASE** | petrol → overprint | **Centrepiece.** Drag to change the brand's tempo against the audience's. Constructive interference is visible in a live sum wave. Align them and the section locks. |
| 05 | **COUNT US IN** | chalk | **Finale.** Tap four times; the site measures your tempo and re-times itself to it. Then contact. |

## 6. Signature

The site is *running*, and the visitor can change what it is running at. Phase-lock (04) proves the
brand idea; tap-tempo (05) hands it to the visitor.

## 7. Stack

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind v4 (CSS-first) · GSAP 3.15 +
ScrollTrigger · Lenis · Canvas 2D · Web Audio (opt-in click track, synthesized — zero assets).
**No Three.js** — nothing in this concept needs a 3D pipeline.
