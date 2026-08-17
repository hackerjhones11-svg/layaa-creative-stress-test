"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BarLines } from "@/components/BarLines";
import { ScrambleText } from "@/components/ScrambleText";
import { useRuntime } from "@/components/Runtime";
import { useQuantizedReveal, useTick } from "@/lib/hooks";
import { CONTACT } from "@/lib/content";
import { DEFAULT_BPM, clock } from "@/lib/clock";
import { clickTrack } from "@/lib/audio";
import styles from "./CountUsIn.module.css";

const DOTS = [0, 1, 2, 3];

/**
 * The finale. Tap four times and the site takes your tempo: `--beat-ms` is
 * rewritten, and because every duration on the page is derived from it, the
 * whole thing re-times — the transport, the rack, the waves, the reveals.
 */
export function CountUsIn() {
  const root = useRef<HTMLElement>(null);
  const timecodeRef = useRef<HTMLSpanElement>(null);
  const { bpm, setBpm, sound, reducedMotion } = useRuntime();
  const [taps, setTaps] = useState(0);
  const [given, setGiven] = useState<number | null>(null);
  const [hit, setHit] = useState(false);
  const dotRefs = useRef<(HTMLElement | null)[]>([]);

  useQuantizedReveal(root, { stagger: 0.25 });

  const tap = useCallback(() => {
    const reading = clock.tap();
    setTaps(clock.tapCount);
    if (sound) clickTrack.click("downbeat");
    if (!reducedMotion) {
      setHit(true);
      window.setTimeout(() => setHit(false), clock.beatMs * 0.6);
    }
    if (reading !== null) {
      setGiven(reading);
      setBpm(reading);
    }
  }, [setBpm, sound, reducedMotion]);

  // A pause resets the count, so the dots always reflect the run in progress.
  useEffect(() => {
    if (taps === 0) return;
    const id = window.setTimeout(() => {
      clock.resetTaps();
      setTaps(0);
    }, 2200);
    return () => window.clearTimeout(id);
  }, [taps]);

  const restore = useCallback(() => {
    clock.resetTaps();
    setTaps(0);
    setGiven(null);
    setBpm(DEFAULT_BPM);
  }, [setBpm]);

  // Idle, the four dots count the bar at the site's current tempo — so the pad
  // is visibly keeping time before you touch it, and visibly changes speed
  // after you do. That is the whole point of the control, shown rather than
  // explained.
  useTick(({ position }) => {
    const beat = Math.floor(position) % 4;
    dotRefs.current.forEach((el, i) => {
      if (!el) return;
      if (i === beat) el.dataset.beat = "1";
      else delete el.dataset.beat;
    });
  }, !reducedMotion && taps === 0);

  useTick(({ position, bpm: current }) => {
    if (!timecodeRef.current) return;
    const totalSeconds = position * (60 / current);
    const h = Math.floor(totalSeconds / 3600) % 24;
    const m = Math.floor(totalSeconds / 60) % 60;
    const s = Math.floor(totalSeconds) % 60;
    const f = Math.floor((position % 1) * 25);
    timecodeRef.current.textContent = [h, m, s, f]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  }, !reducedMotion);

  return (
    <section
      id="contact"
      ref={root}
      data-polarity="chalk"
      data-surface
      className={`section ${styles.section}`}
    >
      <BarLines />

      <div className={`rail layer section-head ${styles.head}`}>
        <span className="legend" data-arm data-arm-group="0">
          05 / Count us in
        </span>
        <span className="legend" data-arm data-arm-group="1">
          {CONTACT.availability}
        </span>
      </div>

      <div className="rail layer">
        <h2 className={styles.title} data-arm data-arm-group="1">
          Count
          <br />
          us in<span>.</span>
        </h2>

        <div className={styles.body}>
          <button
            type="button"
            className={styles.pad}
            data-hit={hit ? "1" : undefined}
            data-cursor="Tap"
            data-arm
            data-arm-group="2"
            onPointerDown={tap}
            onKeyDown={(event) => {
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault();
                tap();
              }
            }}
            aria-label="Tap tempo pad. Tap four times to set the tempo of this site."
          >
            <p className={styles.padPrompt}>
              {given ? "Again, if you like" : "Tap four times, in time"}
            </p>
            <span className={styles.padFoot}>
              <span className={styles.padDots} aria-hidden="true">
                {DOTS.map((i) => (
                  <i
                    key={i}
                    ref={(el) => {
                      dotRefs.current[i] = el;
                    }}
                    data-on={i < Math.min(taps, 4) ? "1" : undefined}
                  />
                ))}
              </span>
              <span className={styles.padReading}>
                <em>{given ? "Yours" : "Now"}</em>
                {(given ?? bpm).toFixed(1)} bpm
              </span>
            </span>
          </button>

          <div className={styles.verdict} data-arm data-arm-group="3">
            <p className={styles.verdictLine}>
              {given ? (
                <>
                  You gave us <b>{given.toFixed(1)} BPM</b>. Everything on this page is now moving
                  at your tempo — the counter, the rack, the waves, every reveal.
                </>
              ) : (
                <>
                  This whole site runs on one clock at {bpm.toFixed(0)} beats a minute. Give us
                  yours and it will move to it. That is more or less the pitch.
                </>
              )}
            </p>
            {given ? (
              <button type="button" className={styles.restore} onClick={restore}>
                Put it back to {DEFAULT_BPM}
              </button>
            ) : null}
          </div>
        </div>

        <div className={styles.contact}>
          <ScrambleText className={styles.email} href={`mailto:${CONTACT.email}`}>
            {CONTACT.email}
          </ScrambleText>
          <div className={styles.links} data-arm data-arm-group="4">
            {CONTACT.socials.map((social) => (
              <a key={social.label} href={social.href} rel="noreferrer noopener" target="_blank">
                {social.label}
              </a>
            ))}
          </div>
        </div>

        <div className={styles.footer}>
          <span className="legend">Layaa — find your rhythm</span>
          <span className="legend">Session 001 · 4/4</span>
          <span className={`legend ${styles.timecode}`} ref={timecodeRef}>
            00:00:00:00
          </span>
        </div>
      </div>
    </section>
  );
}
