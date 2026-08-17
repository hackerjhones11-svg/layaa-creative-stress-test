"use client";

import { useCallback, useRef, useState } from "react";
import { PROJECTS } from "@/lib/content";
import { BarLines } from "@/components/BarLines";
import { Spectrogram } from "@/components/viz/Spectrogram";
import { useQuantizedReveal } from "@/lib/hooks";
import styles from "./SetList.module.css";

/**
 * Selected work as a set list. No cards and no photography — each project's
 * artwork is a spectrogram generated from its own name, sitting in the row
 * itself rather than in a panel chasing the cursor. The caption underneath is
 * the only thing that changes as you read down the list.
 */
export function SetList() {
  const root = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [held, setHeld] = useState(false);

  useQuantizedReveal(root, { stagger: 0.2 });

  const active = PROJECTS[activeIndex];
  const select = useCallback((i: number) => setActiveIndex(i), []);

  return (
    <section id="set" ref={root} data-surface className={`section ${styles.section}`}>
      <BarLines />

      <div className={`rail layer section-head ${styles.head}`}>
        <span className="legend" data-arm data-arm-group="0">
          03 / The set
        </span>
        <span className="legend" data-arm data-arm-group="1">
          Five we can talk about
        </span>
      </div>

      <div className="rail layer">
        <div className={styles.list}>
          {PROJECTS.map((project, i) => (
            <button
              key={project.client}
              type="button"
              className={styles.row}
              data-active={activeIndex === i && held ? "1" : undefined}
              data-cursor={project.runtime}
              data-arm
              data-arm-group={String(i + 1)}
              onMouseEnter={() => {
                select(i);
                setHeld(true);
              }}
              onMouseLeave={() => setHeld(false)}
              onFocus={() => {
                select(i);
                setHeld(true);
              }}
              onBlur={() => setHeld(false)}
              onClick={() => {
                select(i);
                setHeld(true);
              }}
            >
              <span className={styles.line}>
                <span className={styles.index}>{project.index}</span>

                <span className={styles.titleBlock}>
                  <span className={styles.client}>{project.client}</span>
                  <span className={styles.sub}>{project.discipline}</span>
                  <span className={styles.result}>{project.result}</span>
                </span>

                <Spectrogram
                  seed={project.client}
                  className={styles.art}
                  playing={activeIndex === i && held}
                />

                <span className={styles.meta}>
                  <span>{project.year}</span>
                  <span className={styles.runtime}>{project.runtime}</span>
                </span>
              </span>
            </button>
          ))}
        </div>

        <figure className={styles.caption} data-arm data-arm-group="6">
          <figcaption className={styles.captionKey}>
            {active.index} — {active.client}
          </figcaption>
          <blockquote className={styles.captionNote}>{active.note}</blockquote>
        </figure>

        <div className={styles.foot}>
          <span className="legend" data-arm data-arm-group="7">
            Full case studies on request
          </span>
          <span className="legend" data-arm data-arm-group="7">
            Every waveform is rendered from the project&rsquo;s own name
          </span>
        </div>
      </div>
    </section>
  );
}
