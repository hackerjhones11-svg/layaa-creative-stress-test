"use client";

import { useCallback, useRef, useState } from "react";
import { STEPS_PER_BAR } from "@/lib/clock";
import { SERVICES } from "@/lib/content";
import { clickTrack } from "@/lib/audio";
import { BarLines } from "@/components/BarLines";
import { useRuntime } from "@/components/Runtime";
import { useInView, useQuantizedReveal, useTick } from "@/lib/hooks";
import styles from "./Kit.module.css";

const CELLS = Array.from({ length: STEPS_PER_BAR }, (_, i) => i);

/**
 * The rack. Six services, six patterns, one clock — so the whole desk plays a
 * single groove rather than six unrelated animations. Hovering or focusing a
 * strip solos it: everything else drops back, its own steps come up, and its
 * deliverables open underneath.
 */
export function Kit() {
  const root = useRef<HTMLElement>(null);
  const rackRef = useRef<HTMLDivElement>(null);
  const [solo, setSolo] = useState<string | null>(null);
  const { sound, reducedMotion } = useRuntime();
  const inView = useInView(rackRef, "15%");

  // Scrolling the rack out of view drops the solo, without a state write.
  const activeSolo = inView ? solo : null;

  useQuantizedReveal(root, { stagger: 0.2 });

  // One subscription for the whole rack: on each new sixteenth, move the
  // playhead and let the soloed strip speak if the click track is on.
  const lastStep = useRef(-1);
  useTick(
    ({ step }) => {
      if (step === lastStep.current) return;
      lastStep.current = step;
      const rack = rackRef.current;
      if (!rack) return;

      rack.querySelectorAll<HTMLElement>("[data-hit]").forEach((el) => delete el.dataset.hit);
      rack.querySelectorAll<HTMLElement>(`[data-step="${step}"]`).forEach((el) => {
        el.dataset.hit = "1";
      });

      // Read straight from the closure: useTick always calls the latest one.
      if (sound && activeSolo) {
        const service = SERVICES.find((s) => s.name === activeSolo);
        if (service?.pattern.includes(step)) clickTrack.blip(service.hz);
      }
    },
    inView && !reducedMotion,
  );

  const clearSolo = useCallback(() => setSolo(null), []);

  return (
    <section
      id="kit"
      ref={root}
      data-polarity="chalk"
      data-surface
      className={`section ${styles.section}`}
    >
      <BarLines />

      <div className={`rail layer section-head ${styles.head}`}>
        <span className="legend" data-arm data-arm-group="0">
          02 / The kit
        </span>
        <span className="legend" data-arm data-arm-group="1">
          Six strips, one groove
        </span>
      </div>

      <div className="rail layer">
        <div className={styles.opening}>
          <p className={styles.intro} data-arm data-arm-group="1">
            Every service plays a different pattern. They only work because they are counting the
            same bar.
          </p>

          <div className={styles.key} data-arm data-arm-group="2" aria-hidden="true">
            <span className={styles.keyRow}>
              <i
                className={styles.keySwatch}
                style={{ background: "color-mix(in oklab, currentColor 52%, transparent)" }}
              />
              Step this service plays
            </span>
            <span className={styles.keyRow}>
              <i className={styles.keySwatch} style={{ background: "var(--accent)" }} />
              Playhead, 16 steps to the bar
            </span>
          </div>
        </div>

        <div
          className={styles.rack}
          ref={rackRef}
          data-solo={activeSolo ? "1" : undefined}
          onMouseLeave={clearSolo}
        >
          {SERVICES.map((service, i) => (
            <button
              key={service.index}
              type="button"
              className={styles.strip}
              data-soloed={activeSolo === service.name ? "1" : undefined}
              data-cursor="Solo"
              data-arm
              data-arm-group={String(i + 3)}
              onMouseEnter={() => setSolo(service.name)}
              onFocus={() => setSolo(service.name)}
              onBlur={clearSolo}
              onClick={() => setSolo((current) => (current === service.name ? null : service.name))}
              aria-pressed={activeSolo === service.name}
            >
              <span className={styles.index}>{service.index}</span>
              <span className={styles.body}>
                <span className={styles.name}>{service.name}</span>
                <span className={styles.line}>{service.line}</span>
                <span className={styles.detail}>
                  <span>{service.detail}</span>
                </span>
                <span className={styles.pattern} aria-hidden="true">
                  {CELLS.map((step) => (
                    <i
                      key={step}
                      className={styles.cell}
                      data-step={step}
                      data-on={service.pattern.includes(step) ? "1" : undefined}
                    />
                  ))}
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className={styles.foot}>
          <span className="legend" data-arm data-arm-group="9">
            Retained, project, or a single week
          </span>
          <span className="legend" data-arm data-arm-group="9">
            Hover a strip to solo it
          </span>
        </div>
      </div>
    </section>
  );
}
