"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { BarLines } from "@/components/BarLines";
import { useQuantizedReveal, useReducedMotion } from "@/lib/hooks";
import styles from "./Tempo.module.css";

const SHEET = [
  { key: "Founded", value: "2019, in a rehearsal room in Peckham" },
  { key: "Based", value: "London · Lisbon" },
  { key: "Team", value: "14 permanent, and a bench of 40" },
  { key: "Works in", value: "Brand, film, social, creator" },
  { key: "Retainers", value: "Weekly cadence, quarterly review" },
  { key: "Time signature", value: "4/4. Always." },
];

const REPEATS = [0, 1, 2, 3];

export function Tempo() {
  const root = useRef<HTMLElement>(null);
  const brandTrack = useRef<HTMLDivElement>(null);
  const audienceTrack = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useQuantizedReveal(root, { stagger: 0.25 });

  // Tier 3. The two tickers are pulled through the section at different rates
  // and in opposite directions, so they are visibly out of register the whole
  // way down — which is the argument the section is making.
  useGSAP(
    () => {
      if (reducedMotion) return;
      const config = {
        ease: "none" as const,
        scrollTrigger: {
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.8,
        },
      };
      gsap.fromTo(brandTrack.current, { xPercent: -2 }, { xPercent: -26, ...config });
      gsap.fromTo(audienceTrack.current, { xPercent: -24 }, { xPercent: -4, ...config });
    },
    { scope: root, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  return (
    <section id="tempo" ref={root} data-surface className={`section ${styles.section}`}>
      <BarLines />

      <div className={`rail layer section-head ${styles.head}`}>
        <span className="legend" data-arm data-arm-group="0">
          01 / Tempo
        </span>
        <span className="legend" data-arm data-arm-group="1">
          The problem, stated
        </span>
      </div>

      <div className={`layer ${styles.tracks}`}>
        <div className={styles.trackRow}>
          <span className={`${styles.tag} ${styles.tagBrand}`}>Track 1 — Brand</span>
          <div className={styles.track} ref={brandTrack} aria-hidden="true">
            {REPEATS.map((i) => (
              <span key={i} className={styles.trackBrand}>
                A brand has a tempo<i />
              </span>
            ))}
          </div>
          <span className="sr-only">A brand has a tempo.</span>
        </div>

        <div className={styles.trackRow}>
          <span className={`${styles.tag} ${styles.tagAudience}`}>Track 2 — Audience</span>
          <div className={styles.track} ref={audienceTrack} aria-hidden="true">
            {REPEATS.map((i) => (
              <span key={i} className={styles.trackAudience}>
                So does everyone it is talking to<i />
              </span>
            ))}
          </div>
          <span className="sr-only">So does everyone it is talking to.</span>
        </div>
      </div>

      <div className="rail layer">
        <div className={styles.locked}>
          <h2 className={styles.lockedLine} data-arm data-arm-group="0">
            Layaa works in the <em>bar between</em> them.
          </h2>
        </div>

        <div className={styles.grid}>
          <div className={styles.copy}>
            <p data-arm data-arm-group="1">
              Most brands are not quiet. They are just off the beat — publishing when nobody is
              listening, in a cadence nobody has had a chance to learn. The work looks fine in the
              deck and lands in an empty room.
            </p>
            <p data-arm data-arm-group="2">
              We start from the other side.{" "}
              <strong>What is the audience already doing weekly?</strong> What do they show up for,
              and when? Then we build the ideas, the formats and the production rhythm that let a
              brand sit on that beat instead of fighting it.
            </p>
          </div>

          <dl className={styles.sheet} data-arm data-arm-group="2">
            {SHEET.map((row) => (
              <div className={styles.sheetRow} key={row.key}>
                <dt className={styles.sheetKey}>{row.key}</dt>
                <dd className={styles.sheetValue}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
