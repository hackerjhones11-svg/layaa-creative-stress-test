/**
 * Deterministic artwork. No stock photography ships with this site — every
 * project's visual is a spectrogram synthesized from its own name, so the same
 * project always draws the same picture, on the server and in the browser.
 */

export function hashString(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 — small, fast, and good enough for pictures. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Spectrogram = {
  columns: number;
  bands: number;
  /** Row-major energy values, 0–1, length = columns * bands. */
  data: Float32Array;
};

/**
 * Builds something that reads as music rather than as noise: low bands carry a
 * kick on the quarter notes, high bands carry hats on the offbeats, and the
 * mids follow a slow contour that drifts across the clip.
 */
export function spectrogram(seed: string, columns = 72, bands = 16): Spectrogram {
  const rnd = seeded(hashString(seed));
  const data = new Float32Array(columns * bands);

  const kickEvery = rnd() > 0.4 ? 4 : 6;
  const hatOffset = rnd() > 0.5 ? 2 : 3;
  const contourSpeed = 0.6 + rnd() * 1.8;
  const contourPhase = rnd() * Math.PI * 2;
  // Every arrangement has a quiet passage; no two have it in the same place.
  const breakStart = 0.42 + rnd() * 0.34;
  const breakEnd = breakStart + 0.07 + rnd() * 0.08;

  for (let x = 0; x < columns; x++) {
    const u = x / columns;
    const kick = x % kickEvery === 0 ? 1 : 0;
    const hat = x % kickEvery === hatOffset ? 1 : 0;
    const contour = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * contourSpeed + contourPhase);
    const arrangement = u > breakStart && u < breakEnd ? 0.28 : 1;

    for (let y = 0; y < bands; y++) {
      const t = y / (bands - 1); // 0 = low, 1 = high
      const low = Math.max(0, 1 - t * 3.2) * kick * (0.8 + rnd() * 0.2);
      const high = Math.max(0, (t - 0.62) * 2.8) * hat * (0.55 + rnd() * 0.45);
      const mid = Math.max(0, 1 - Math.abs(t - contour * 0.75) * 3.6) * (0.4 + rnd() * 0.5);
      const floorNoise = rnd() * 0.05;
      data[y * columns + x] = Math.min(1, (low + high + mid + floorNoise) * arrangement);
    }
  }

  return { columns, bands, data };
}
