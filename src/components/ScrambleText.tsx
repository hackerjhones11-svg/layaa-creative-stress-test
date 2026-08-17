"use client";

import { useCallback, useEffect, useRef } from "react";
import { clock } from "@/lib/clock";
import { useReducedMotion } from "@/lib/hooks";

const GLYPHS = "@#%&*+=/\\<>[]{}0123456789";

type Props = {
  children: string;
  className?: string;
  href?: string;
};

/**
 * The address resolves out of noise across one beat. Tier 4 in that it starts
 * the instant you point at it, but its duration is the clock's, like
 * everything else.
 */
export function ScrambleText({ children, className, href }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const reducedMotion = useReducedMotion();

  const run = useCallback(() => {
    if (reducedMotion) return;
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);

    const text = children;
    const duration = clock.beatMs * 1.2;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // Letters settle left to right, so the address reads as it arrives.
      const settled = progress * text.length;
      el.textContent = text
        .split("")
        .map((char, i) => {
          if (char === " " || i < settled) return char;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join("");
      if (progress < 1) frame.current = requestAnimationFrame(step);
      else el.textContent = text;
    };

    frame.current = requestAnimationFrame(step);
  }, [children, reducedMotion]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Handlers live on the outer element only — when this renders as a link,
  // putting them on both fired `run` twice per hover.
  const content = <span ref={ref}>{children}</span>;

  return href ? (
    <a className={className} href={href} onPointerEnter={run} onFocus={run}>
      {content}
    </a>
  ) : (
    <span className={className} onPointerEnter={run} onFocus={run}>
      {content}
    </span>
  );
}
