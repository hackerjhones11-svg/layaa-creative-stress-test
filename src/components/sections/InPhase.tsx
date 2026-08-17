"use client";

import { useCallback, useRef, useState } from "react";
import { BarLines } from "@/components/BarLines";
import { LOCK_WINDOW, PhaseMachine } from "@/components/viz/PhaseMachine";
import { useRuntime } from "@/components/Runtime";
import { useQuantizedReveal } from "@/lib/hooks";
import { clock } from "@/lib/clock";
import { clickTrack } from "@/lib/audio";
import styles from "./InPhase.module.css";

/**
 * The centrepiece. The brand idea, made operable: slide one voice against the
 * other until they agree, and the sum of the two gets loud.
 */
export function InPhase() {
  const root = useRef<HTMLElement>(null);
  const [offset, setOffset] = useState(-0.34);
  const [grabbed, setGrabbed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [flash, setFlash] = useState(false);
  const { sound, reducedMotion } = useRuntime();

  useQuantizedReveal(root, { stagger: 0.25 });

  // Lock only ever happens under the visitor's own hand, so it lives on the
  // scrub path — the idle drift passes through zero without claiming it.
  const handleScrub = useCallback(
    (next: number) => {
      setGrabbed(true);
      if (locked || Math.abs(next) > LOCK_WINDOW) {
        setOffset(next);
        return;
      }

      setOffset(0);
      setLocked(true);
      if (!reducedMotion) {
        setFlash(true);
        window.setTimeout(() => setFlash(false), clock.beatMs * 2.2);
      }
      if (sound) {
        clickTrack.blip(311, 0.2);
        window.setTimeout(() => clickTrack.blip(466, 0.16), clock.beatMs * 0.5);
      }
    },
    [locked, reducedMotion, sound],
  );

  const handleDrift = useCallback((next: number) => setOffset(next), []);
  const handleGrab = useCallback(() => setGrabbed(true), []);

  const reset = useCallback(() => {
    setLocked(false);
    setGrabbed(false);
    setOffset(-0.34);
  }, []);

  const sync = Math.round((1 - Math.abs(offset) / 0.5) * 100);
  const deltaMs = Math.round(offset * clock.beatMs);

  return (
    <section
      id="phase"
      ref={root}
      className={`section ${styles.section}`}
      data-surface
      data-locked={locked ? "1" : undefined}
    >
      <BarLines />
      <span className={styles.flash} data-flash={flash ? "1" : undefined} aria-hidden="true" />

      <div className={`rail layer section-head ${styles.head}`}>
        <span className="legend" data-arm data-arm-group="0">
          04 / In phase
        </span>
        <span className="legend" data-arm data-arm-group="1">
          {locked ? "Locked" : "Drag the frame"}
        </span>
      </div>

      <div className="rail layer">
        <h2 className={styles.title} data-arm data-arm-group="1">
          {locked ? "In phase." : "Two waves. One bar."}
        </h2>

        <div data-arm data-arm-group="2">
          <PhaseMachine
            offset={offset}
            locked={locked}
            grabbed={grabbed}
            onScrub={handleScrub}
            onDrift={handleDrift}
            onGrab={handleGrab}
          />
        </div>

        <div className={styles.controls}>
          <div className={styles.stack}>
            <div className={styles.readouts}>
              <span className={styles.readout}>
                <span className={styles.readoutKey}>Offset</span>
                <span className={styles.readoutValue}>
                  {deltaMs > 0 ? "+" : ""}
                  {deltaMs} ms
                </span>
              </span>
              <span className={styles.readout}>
                <span className={styles.readoutKey}>Sync</span>
                <span className={styles.readoutValue}>{sync}%</span>
              </span>
              <span className={styles.readout}>
                <span className={styles.readoutKey}>State</span>
                <span className={styles.readoutValue}>
                  {locked ? "Locked" : grabbed ? "Seeking" : "Drifting"}
                </span>
              </span>
            </div>

            <label className={styles.fader}>
              <span className={styles.readoutKey}>Brand phase</span>
              <input
                className={styles.faderInput}
                type="range"
                min={-0.5}
                max={0.5}
                step={0.002}
                value={offset}
                onChange={(event) => handleScrub(Number(event.target.value))}
                aria-label="Brand phase offset, in beats"
                aria-valuetext={`${deltaMs} milliseconds, ${sync} percent in sync`}
              />
            </label>
          </div>

          <div className={styles.resolve}>
            <p className={styles.unlocked}>
              The brand is publishing. The audience is listening. Both are moving — they are just
              not moving together, so everything cancels out. Slide one against the other until the
              sum below stops fighting itself.
            </p>
            <div className={styles.locked}>
              <p>
                That is the whole job. Nothing here got louder, and nobody spent more. The two
                waves were simply put on the same beat, and what was cancelling started adding up.
              </p>
              {locked ? (
                <button type="button" className={styles.reset} onClick={reset}>
                  Knock it out again
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
