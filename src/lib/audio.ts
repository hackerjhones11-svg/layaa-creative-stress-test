/**
 * The click track. Off by default; the visitor turns it on from the transport.
 *
 * Everything is synthesized — no audio files ship with this site. A click is a
 * filtered noise burst with a short pitched body; a blip is a plucked sine.
 */

type Voice = "click" | "downbeat";

class ClickTrack {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private on = false;

  get enabled() {
    return this.on;
  }

  /**
   * Must be called from a user gesture — browsers require it. Returns false
   * rather than throwing if audio is unavailable or the browser refuses to
   * start it, so the caller can leave its control honestly switched off.
   */
  async enable(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    try {
      if (!this.ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return false;
        this.ctx = new Ctor();
        this.bus = this.ctx.createGain();
        this.bus.gain.value = 0.34;
        this.bus.connect(this.ctx.destination);
        this.noise = this.makeNoise(this.ctx);
      }
      await this.ctx.resume();
      this.on = this.ctx.state === "running";
      return this.on;
    } catch {
      this.on = false;
      return false;
    }
  }

  disable() {
    this.on = false;
    void this.ctx?.suspend();
  }

  private makeNoise(ctx: AudioContext) {
    const length = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  click(voice: Voice = "click") {
    const ctx = this.ctx;
    const bus = this.bus;
    const noise = this.noise;
    if (!this.on || !ctx || !bus || !noise) return;

    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = voice === "downbeat" ? 2400 : 1500;
    bp.Q.value = 1.4;

    const g = ctx.createGain();
    const peak = voice === "downbeat" ? 0.5 : 0.22;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

    src.connect(bp).connect(g).connect(bus);
    src.start(t);
    src.stop(t + 0.09);
  }

  blip(frequency: number, level = 0.16) {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!this.on || !ctx || !bus) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(frequency, t);
    osc.frequency.exponentialRampToValueAtTime(frequency * 0.86, t + 0.14);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

    osc.connect(g).connect(bus);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}

export const clickTrack = new ClickTrack();
