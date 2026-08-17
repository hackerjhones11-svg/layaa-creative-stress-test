"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/lib/hooks";
import styles from "./Splice.module.css";

type Props = {
  index: string;
  label: string;
  /** Polarity of the section this splice runs into. */
  polarity?: "petrol" | "chalk";
};

const REPEATS = 16;

/**
 * The transition between sections. Tier 3 — scrubbed, not quantized: the strip
 * tracks the scroll directly, so passing between two sections feels like
 * spooling through leader tape rather than like an animation being triggered.
 */
export function Splice({ index, label, polarity = "petrol" }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion || !strip.current) return;
      gsap.fromTo(
        strip.current,
        { xPercent: 0 },
        {
          xPercent: -50,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.6,
          },
        },
      );
    },
    { scope: root, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  // Doubled so the strip can travel half its width and still fill the viewport.
  const cells = Array.from({ length: REPEATS * 2 }, (_, i) => i);

  return (
    <div
      ref={root}
      className={styles.splice}
      data-polarity={polarity === "chalk" ? "chalk" : undefined}
      data-surface
      aria-hidden="true"
    >
      <div className={styles.strip} ref={strip}>
        {cells.map((i) => (
          <span key={i} className={styles.cell} data-accent={i % 4 === 0 ? "1" : undefined}>
            <b>{index}</b>
            {label}
            <i />
          </span>
        ))}
      </div>
    </div>
  );
}
