"use client";

import { useCallback, useEffect, useRef } from "react";
import { PALETTE } from "@/lib/palette";
import { useCanvas, useInView, useTick } from "@/lib/hooks";
import { useRuntime } from "@/components/Runtime";
import { clock } from "@/lib/clock";
import styles from "./PhaseMachine.module.css";

const TAU = Math.PI * 2;
const CYCLES = 2.6;
/** Within this fraction of a beat the two voices count as locked. */
export const LOCK_WINDOW = 0.028;
export const PHASE_RANGE = 0.5;

type Props = {
  /** Phase difference between the two voices, in beats. */
  offset: number;
  locked: boolean;
  /** The visitor moved it. Only this path can lock. */
  onScrub: (offset: number) => void;
  /** The idle drift moved it. Passes through zero without claiming the lock. */
  onDrift: (offset: number) => void;
  /** Called on pointer-down, so the drift stops the moment it is grabbed. */
  onGrab: () => void;
  grabbed: boolean;
};

const clamp = (n: number) => Math.max(-PHASE_RANGE, Math.min(PHASE_RANGE, n));

/**
 * Two waves and their sum. Drag horizontally to slide the brand's phase
 * against the audience's; the sum below shows the interference directly, so
 * alignment is something you see rather than something you're told.
 *
 * Until the visitor takes hold of it, it drifts on its own — the section
 * demonstrates itself.
 */
export function PhaseMachine({ offset, locked, onScrub, onDrift, onGrab, grabbed }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapRef, "10%");
  const { reducedMotion } = useRuntime();
  const { width, height } = useCanvas(canvasRef);

  const draw = useCallback(
    (position: number, phase: number, isLocked: boolean) => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx || !width || !height) return;

      ctx.clearRect(0, 0, width, height);

      const inputMid = height * 0.27;
      const inputAmp = height * 0.15;
      const sumMid = height * 0.72;
      // Budgeted so a fully constructive sum still fits inside the frame:
      // peak travel is sumAmp * 2 * 0.92, which must stay under 0.26 * height.
      const sumAmp = height * 0.135;

      // Ruler.
      ctx.fillStyle = PALETTE.legend;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(0, Math.round(height * 0.48), width, 1);
      for (let x = 0; x <= width; x += width / 16) {
        ctx.fillRect(Math.round(x), Math.round(height * 0.48) - 4, 1, 9);
      }
      ctx.globalAlpha = 1;

      const base = position * 0.22;
      const drawWave = (
        mid: number,
        amp: number,
        shift: number,
        color: string | CanvasGradient,
        lineWidth: number,
      ) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 2) {
          const y = mid - Math.sin(((x / width) * CYCLES + base + shift) * TAU) * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      if (isLocked) {
        // The two voices are now one line, and it is made of both inks.
        const merged = ctx.createLinearGradient(0, 0, width, 0);
        merged.addColorStop(0, PALETTE.brand);
        merged.addColorStop(0.5, PALETTE.audience);
        merged.addColorStop(1, PALETTE.brand);
        drawWave(inputMid, inputAmp, 0, merged, 2.6);
      } else {
        drawWave(inputMid, inputAmp, 0, PALETTE.audience, 1.6);
        drawWave(inputMid, inputAmp, phase, PALETTE.brand, 1.6);
      }

      // The sum: constructive interference is the point of the section, so it
      // is drawn at true amplitude rather than normalised.
      const merge = Math.abs(Math.cos(phase * Math.PI));
      ctx.strokeStyle = isLocked ? PALETTE.overprint : PALETTE.chalk;
      ctx.lineWidth = isLocked ? 3 : 2;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const u = (x / width) * CYCLES + base;
        const y =
          sumMid - ((Math.sin(u * TAU) + Math.sin((u + phase) * TAU)) / 2) * sumAmp * 2 * 0.92;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Envelope guides, so a cancelled sum still reads as "cancelled".
      ctx.strokeStyle = PALETTE.legend;
      ctx.globalAlpha = 0.3;
      ctx.setLineDash([2, 5]);
      ctx.lineWidth = 1;
      [-1, 1].forEach((sign) => {
        ctx.beginPath();
        ctx.moveTo(0, sumMid + sign * sumAmp * 2 * 0.92 * merge);
        ctx.lineTo(width, sumMid + sign * sumAmp * 2 * 0.92 * merge);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    },
    [width, height],
  );

  useTick(({ position }) => draw(position, offset, locked), inView && !reducedMotion);

  // Redraw on size or state changes even when the clock is stopped.
  useEffect(() => {
    draw(clock.snapshot().position, offset, locked);
  }, [draw, offset, locked]);

  // Drift on its own until somebody takes hold of it.
  useTick(
    ({ dt }) => {
      const next = offset + dt * 0.055;
      onDrift(next > PHASE_RANGE ? -PHASE_RANGE : next);
    },
    inView && !grabbed && !locked && !reducedMotion,
  );

  // ---- Drag ---------------------------------------------------------------
  const dragRef = useRef<{ id: number; x: number; from: number } | null>(null);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const el = event.currentTarget;
      // Capture can throw if the pointer is already gone; the drag still works.
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        /* no capture available — fall back to plain move tracking */
      }
      dragRef.current = { id: event.pointerId, x: event.clientX, from: offset };
      onGrab();
    },
    [offset, onGrab],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      const frameWidth = wrapRef.current?.clientWidth ?? 1;
      // One full frame width of travel is one beat of phase.
      onScrub(clamp(drag.from + (event.clientX - drag.x) / frameWidth));
    },
    [onScrub],
  );

  const endDrag = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.id === event.pointerId) dragRef.current = null;
  }, []);

  return (
    <div
      ref={wrapRef}
      className={styles.machine}
      data-locked={locked ? "1" : undefined}
      data-cursor={locked ? "Locked" : "Drag"}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <canvas ref={canvasRef} className={styles.canvas} />
      <span className={`${styles.tag} ${styles.tagInputs}`}>Brand · Audience</span>
      <span className={`${styles.tag} ${styles.tagSum}`}>Sum</span>
    </div>
  );
}
