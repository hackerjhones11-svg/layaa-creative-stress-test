/**
 * The clock. One rAF loop for the whole site.
 *
 * Everything visual on this page derives its timing from here: the CSS custom
 * properties written on `:root` each frame, the canvases that subscribe for a
 * tick, and the quantized entrance animations that wait for the next eighth
 * note before they fire.
 *
 * Because every CSS duration is written as `calc(var(--beat-ms) * Nms)`,
 * changing the tempo re-times the entire page in one assignment.
 */

export const DEFAULT_BPM = 104;
const MIN_BPM = 40;
const MAX_BPM = 200;

/** Beats per bar. Everything here is in 4/4. */
export const BEATS_PER_BAR = 4;
/** Sixteenth notes per bar — the resolution of the step sequencer. */
export const STEPS_PER_BAR = 16;

export type Tick = {
  /** High-resolution timestamp for this frame, in ms. */
  time: number;
  /** Seconds elapsed since the previous frame, clamped. */
  dt: number;
  /** Musical position in beats since the clock started. Fractional. */
  position: number;
  /** 0 → 1 across the current beat. */
  beatPhase: number;
  /** 1 at each beat onset, decaying toward 0. */
  env: number;
  /** Current sixteenth-note step within the bar, 0–15. */
  step: number;
  /** Current bpm, so subscribers don't have to read it separately. */
  bpm: number;
};

type TickListener = (tick: Tick) => void;
type BpmListener = (bpm: number) => void;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

class BeatClock {
  private bpm = DEFAULT_BPM;
  private position = 0;
  private lastTime = 0;
  private frame: number | null = null;
  private running = false;

  /** When false the clock holds still — see `prefers-reduced-motion`. */
  private autonomous = true;

  /**
   * When false the loop still runs and still emits ticks, but the visual
   * custom properties stay at rest. That is what lets somebody who has asked
   * for reduced motion still turn the click track on: they get the beat
   * without the page starting to move.
   */
  private visuals = true;

  private tickListeners = new Set<TickListener>();
  private bpmListeners = new Set<BpmListener>();

  private taps: number[] = [];

  get currentBpm() {
    return this.bpm;
  }

  get beatMs() {
    return 60000 / this.bpm;
  }

  /**
   * Tempo changes preserve musical position, so the pulse never jumps — it
   * simply starts moving at a different rate from wherever it already was.
   */
  setBpm(next: number) {
    const value = clamp(Math.round(next * 10) / 10, MIN_BPM, MAX_BPM);
    if (value === this.bpm) return;
    this.bpm = value;
    this.writeTempoVars();
    this.bpmListeners.forEach((fn) => fn(value));
  }

  /**
   * Feed in one tap. Returns the derived tempo once there are enough taps to
   * be meaningful, otherwise null. Intervals older than two seconds start a
   * new measurement rather than averaging across a pause.
   */
  tap(now = performance.now()): number | null {
    const last = this.taps[this.taps.length - 1];
    if (last !== undefined && now - last > 2000) this.taps = [];
    this.taps.push(now);
    if (this.taps.length > 6) this.taps.shift();
    if (this.taps.length < 3) return null;

    const intervals: number[] = [];
    for (let i = 1; i < this.taps.length; i++) intervals.push(this.taps[i] - this.taps[i - 1]);
    // Median, not mean: one clumsy tap shouldn't drag the whole reading.
    const sorted = [...intervals].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

    return clamp(Math.round((60000 / median) * 10) / 10, MIN_BPM, MAX_BPM);
  }

  resetTaps() {
    this.taps = [];
  }

  get tapCount() {
    return this.taps.length;
  }

  onTick(fn: TickListener) {
    this.tickListeners.add(fn);
    return () => {
      this.tickListeners.delete(fn);
    };
  }

  onBpm(fn: BpmListener) {
    this.bpmListeners.add(fn);
    return () => {
      this.bpmListeners.delete(fn);
    };
  }

  /**
   * Tier 2. Run `fn` on the next boundary of the given division (2 = eighth
   * notes, 4 = sixteenths). The wait is never longer than ~140ms at 104bpm,
   * which reads as precision rather than as lag — but it means reveals land
   * on the grid instead of wherever the scroll happened to stop.
   */
  onNextDivision(division: number, fn: () => void): () => void {
    if (!this.autonomous) {
      fn();
      return () => {};
    }
    const stepBeats = 1 / division;
    const into = this.position % stepBeats;
    const waitBeats = stepBeats - into;
    const id = window.setTimeout(fn, waitBeats * this.beatMs);
    return () => window.clearTimeout(id);
  }

  setAutonomous(value: boolean) {
    if (this.autonomous === value) return;
    this.autonomous = value;
    if (value) {
      this.start();
    } else {
      this.stop();
      this.writeRestingVars();
    }
  }

  setVisuals(value: boolean) {
    if (this.visuals === value) return;
    this.visuals = value;
    if (!value) this.writeRestingVars();
  }

  start() {
    if (this.running || typeof window === "undefined") return;
    this.running = true;
    this.lastTime = performance.now();
    this.writeTempoVars();
    if (!this.autonomous) {
      this.writeRestingVars();
      this.running = false;
      return;
    }
    this.frame = requestAnimationFrame(this.loop);
  }

  stop() {
    this.running = false;
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  private loop = (time: number) => {
    if (!this.running) return;
    // A backgrounded tab hands back a huge dt; clamp so the groove doesn't
    // leap forward when the visitor comes back.
    const dt = Math.min((time - this.lastTime) / 1000, 0.1);
    this.lastTime = time;
    this.position += (dt * this.bpm) / 60;

    const beatPhase = this.position % 1;
    // Exponential decay: a hard attack on the beat, gone before the next one.
    const env = Math.exp(-5.2 * beatPhase);
    const barPhase = (this.position % BEATS_PER_BAR) / BEATS_PER_BAR;
    const step = Math.floor(this.position * 4) % STEPS_PER_BAR;

    // Only the two properties the stylesheets actually read are written. Every
    // write here invalidates style for the elements that reference it, so an
    // unread variable is pure cost sixty times a second.
    if (this.visuals) {
      const root = document.documentElement.style;
      root.setProperty("--env", env.toFixed(3));
      root.setProperty("--phase", barPhase.toFixed(4));
    }

    if (this.tickListeners.size) {
      const tick: Tick = {
        time,
        dt,
        position: this.position,
        beatPhase,
        env,
        step,
        bpm: this.bpm,
      };
      this.tickListeners.forEach((fn) => fn(tick));
    }

    this.frame = requestAnimationFrame(this.loop);
  };

  private writeTempoVars() {
    if (typeof document === "undefined") return;
    const root = document.documentElement.style;
    root.setProperty("--beat-ms", this.beatMs.toFixed(3));
    root.setProperty("--bpm", this.bpm.toFixed(1));
  }

  /** Everything at rest, so a static page still reads as designed. */
  private writeRestingVars() {
    if (typeof document === "undefined") return;
    const root = document.documentElement.style;
    root.setProperty("--env", "0");
    root.setProperty("--phase", "0");
  }

  /** One frame's worth of state without running the loop. */
  snapshot(): Tick {
    return {
      time: typeof performance === "undefined" ? 0 : performance.now(),
      dt: 0,
      position: this.position,
      beatPhase: this.position % 1,
      env: 0,
      step: Math.floor(this.position * 4) % STEPS_PER_BAR,
      bpm: this.bpm,
    };
  }
}

export const clock = new BeatClock();
