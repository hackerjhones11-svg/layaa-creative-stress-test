"use client";

import { useEffect, useRef } from "react";
import { spectrogram } from "@/lib/generate";
import { PALETTE } from "@/lib/palette";
import { useCanvas } from "@/lib/hooks";
import styles from "./Spectrogram.module.css";

type Props = {
  /** Anything stable — the same seed always draws the same picture. */
  seed: string;
  className?: string;
  /** Only the row being read runs its playhead. */
  playing?: boolean;
};

/**
 * A project's artwork, synthesized from its name. Low bands take the brand
 * ink, the top bands take the audience ink, and a playhead crosses the frame
 * once a bar so the still image is still on the clock.
 */
export function Spectrogram({ seed, className, playing = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { width, height } = useCanvas(canvasRef);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !width || !height) return;

    // Short strips get fewer, chunkier bands — sixteen of them at 50px tall
    // turns into mush.
    const bandCount = height < 90 ? 9 : 16;
    const { columns, bands, data } = spectrogram(seed, Math.round(width / 9), bandCount);
    const cw = width / columns;
    const ch = height / bands;

    ctx.clearRect(0, 0, width, height);
    for (let y = 0; y < bands; y++) {
      const high = y / (bands - 1) > 0.66;
      for (let x = 0; x < columns; x++) {
        const energy = data[y * columns + x];
        // Fewer, brighter cells: a low alpha ramp over a near-black ground
        // turns amber into olive and pink into mauve.
        if (energy < 0.18) continue;
        ctx.globalAlpha = Math.min(1, 0.38 + energy * 0.62);
        ctx.fillStyle = high ? PALETTE.audience : energy > 0.74 ? PALETTE.overprint : PALETTE.brand;
        // Drawn bottom-up: low frequencies sit at the bottom, as they should.
        ctx.fillRect(
          Math.floor(x * cw),
          Math.floor(height - (y + 1) * ch),
          Math.max(1, Math.ceil(cw) - 1),
          Math.max(1, Math.ceil(ch) - 1),
        );
      }
    }
    ctx.globalAlpha = 1;
  }, [seed, width, height]);

  return (
    <span className={`${styles.frame} ${className ?? ""}`} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} />
      {playing ? <span className={styles.playhead} /> : null}
    </span>
  );
}
