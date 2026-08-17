"use client";

import { useEffect, useRef, useState } from "react";
import { Oscilloscope } from "@/components/viz/Oscilloscope";
import { BarLines } from "@/components/BarLines";
import { scrollToSection } from "@/components/SmoothScroll";
import { useRuntime } from "@/components/Runtime";
import { useTick } from "@/lib/hooks";
import { clock } from "@/lib/clock";
import styles from "./CountIn.module.css";

const COUNTS = ["1", "2", "3", "4"];
const LAST_WORD = "Rhythm".split("");

/** Landing beats for the count-in, in eighth and sixteenth notes. */
const CUE = {
  counts: [0, 0.5, 1, 1.5],
  find: 2,
  your: 2.25,
  rhythm: 2.5,
  rest: 3,
} as const;

export function CountIn() {
  const { reducedMotion } = useRuntime();
  const [landed, setLanded] = useState<Record<string, boolean>>({});
  const [lit, setLit] = useState(-1);
  const countRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // Reduced motion skips the count-in entirely: the words are simply already
  // there, derived rather than assigned.
  const hasLanded = (key: string) => reducedMotion || landed[key] === true;

  // The count-in. Four ticks, then the words land on the fill into the bar.
  useEffect(() => {
    if (reducedMotion) return;

    const beat = clock.beatMs;
    const timers: number[] = [];
    const at = (beats: number, fn: () => void) => timers.push(window.setTimeout(fn, beats * beat));

    CUE.counts.forEach((b, i) => at(b, () => setLit(i)));
    at(CUE.find, () => {
      setLit(-1);
      setLanded((s) => ({ ...s, find: true }));
    });
    at(CUE.your, () => setLanded((s) => ({ ...s, your: true })));
    at(CUE.rhythm, () => setLanded((s) => ({ ...s, rhythm: true })));
    at(CUE.rest, () => setLanded((s) => ({ ...s, rest: true })));

    return () => timers.forEach(window.clearTimeout);
  }, [reducedMotion]);

  // Once the intro is over the four digits keep counting the bar, live.
  useTick(({ position }) => {
    const beat = Math.floor(position) % 4;
    countRefs.current.forEach((el, i) => {
      if (!el) return;
      if (i === beat) el.dataset.on = "1";
      else delete el.dataset.on;
    });
  }, !reducedMotion && landed.rest === true);

  return (
    <section
      id="count-in"
      data-polarity="chalk"
      data-surface
      className={`section ${styles.section}`}
    >
      <BarLines />
      <div className={`rail layer section-head ${styles.top}`}>
        <span className="legend">
          Creative content company<span className={styles.est}> — est. 2019</span>
        </span>
        <div className={styles.count} aria-hidden="true">
          {COUNTS.map((c, i) => (
            <span
              key={c}
              ref={(el) => {
                countRefs.current[i] = el;
              }}
              data-on={lit === i ? "1" : undefined}
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      <div className={`rail layer ${styles.stage}`}>
        <h1 className={styles.headline}>
          <span className={`${styles.line} ${styles.small}`}>
            <span className={styles.word} data-landed={hasLanded("find") ? "1" : undefined}>
              Find
            </span>
          </span>
          <span className={`${styles.line} ${styles.small}`}>
            <span className={styles.word} data-landed={hasLanded("your") ? "1" : undefined}>
              Your
            </span>
            <span className={styles.scope} data-landed={hasLanded("your") ? "1" : undefined}>
              <Oscilloscope />
            </span>
          </span>
          <span className={`${styles.line} ${styles.mega}`}>
            <span className={styles.word} data-landed={hasLanded("rhythm") ? "1" : undefined}>
              {LAST_WORD.map((letter, i) => (
                <span
                  key={`${letter}-${i}`}
                  className={styles.letter}
                  style={{ "--i": i } as React.CSSProperties}
                >
                  {letter}
                </span>
              ))}
            </span>
          </span>
        </h1>
      </div>

      <div className={`rail layer ${styles.foot}`}>
        <p className={styles.blurb}>
          <b>Layaa</b> is a creative content company. We work out the tempo an audience already
          moves at, then put the brand on it.
        </p>

        <div className={styles.key} aria-hidden="true">
          <span className={styles.keyItem}>
            <span className={styles.keyBars}>
              <i />
              <i />
              <i />
            </span>
            Brand
          </span>
          <span className={styles.keyItem}>
            <span className={styles.keyLine} />
            Audience
          </span>
        </div>

        <button type="button" className={styles.cue} onClick={() => scrollToSection("tempo")}>
          <span className={styles.cueTick} />
          00 → 01
        </button>
      </div>
    </section>
  );
}
