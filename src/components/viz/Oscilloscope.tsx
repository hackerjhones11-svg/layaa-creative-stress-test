"use client";

import { useCallback, useEffect, useRef } from "react";
import { PALETTE } from "@/lib/palette";
import { useCanvas, useInView, useTick } from "@/lib/hooks";
import { useRuntime } from "@/components/Runtime";
import { clock } from "@/lib/clock";

const TAU = Math.PI * 2;

type Props = {
  /** How fast the audience wave drifts against the brand wave. */
  drift?: number;
  /** Wave cycles across the full width. */
  cycles?: number;
  className?: string;
};

/**
 * Two voices, drawn two different ways: the brand is sampled into vertical
 * bars — the way an editor draws a rendered waveform — and the audience is a
 * single continuous line. They share a wavelength and slide slowly out of
 * phase, which is the whole argument of the site in one strip.
 */
export function Oscilloscope({ drift = 0.055, cycles = 3.2, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(wrapRef, "10%");
  const { reducedMotion } = useRuntime();
  const { width, height } = useCanvas(canvasRef);

  const draw = useCallback(
    (position: number) => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx || !width || !height) return;

      ctx.clearRect(0, 0, width, height);
      const mid = height / 2;
      const amp = height * 0.33;

      // Centre line with ruler ticks — this is a measuring instrument.
      ctx.fillStyle = PALETTE.legend;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(0, mid, width, 1);
      for (let x = 0; x < width; x += 24) {
        const tall = x % 96 === 0;
        ctx.fillRect(x, mid - (tall ? 5 : 2), 1, tall ? 10 : 4);
      }
      ctx.globalAlpha = 1;

      const phaseA = position * 0.25;
      const phaseB = phaseA * (1 + drift) + 0.18;

      // Brand — rendered bars.
      ctx.fillStyle = PALETTE.brand;
      const gap = width < 520 ? 5 : 7;
      for (let x = 0; x <= width; x += gap) {
        const y = Math.sin(((x / width) * cycles + phaseA) * TAU) * amp;
        const h = Math.max(1.5, Math.abs(y));
        ctx.fillRect(x, y > 0 ? mid : mid - h, 2, h);
      }

      // Audience — one continuous line.
      ctx.strokeStyle = PALETTE.audience;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const y = mid - Math.sin(((x / width) * cycles + phaseB) * TAU) * amp * 0.86;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    },
    [width, height, drift, cycles],
  );

  useTick(({ position }) => draw(position), inView && !reducedMotion);

  // A still frame has to read as designed too — redraw whenever the size or
  // the draw itself changes, including when the clock is stopped.
  useEffect(() => {
    draw(clock.snapshot().position);
  }, [draw]);

  return (
    <span
      ref={wrapRef}
      className={className}
      aria-hidden="true"
      style={{ display: "block", width: "100%", height: "100%" }}
    >
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </span>
  );
}
