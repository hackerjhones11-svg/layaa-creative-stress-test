"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BEATS_PER_BAR, STEPS_PER_BAR } from "@/lib/clock";
import { SECTIONS } from "@/lib/content";
import { useRuntime } from "@/components/Runtime";
import { useTick } from "@/lib/hooks";
import { scrollToSection } from "@/components/SmoothScroll";
import styles from "./TransportRail.module.css";

const STEPS = Array.from({ length: STEPS_PER_BAR }, (_, i) => i);

/**
 * The transport. This is the site navigation, but it reads as the top of a
 * tape machine: a position counter, the tempo, a step strip showing where in
 * the bar the site currently is, and a playhead that tracks the scroll.
 */
export function TransportRail() {
  const { bpm, sound, toggleSound, soundBlocked, reducedMotion } = useRuntime();
  const counterRef = useRef<HTMLSpanElement>(null);
  const stepRef = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  // Written straight to the DOM: this changes seven times a second and has no
  // business re-rendering a React tree.
  useTick(({ position, step }) => {
    const bar = Math.floor(position / BEATS_PER_BAR) + 1;
    const beat = Math.floor(position % BEATS_PER_BAR) + 1;
    const sixteenth = (step % 4) + 1;
    if (counterRef.current) {
      counterRef.current.textContent = `${String(bar % 1000).padStart(3, "0")}.${beat}.${sixteenth}`;
    }
    if (stepRef.current) {
      stepRef.current.style.transform = `translateX(calc(${step} * (100% + 2px)))`;
    }
  }, !reducedMotion);

  // The rail's height only changes on resize, so it is measured there rather
  // than read back on every scroll frame.
  useEffect(() => {
    const header = headerRef.current;
    const scrim = scrimRef.current;
    if (!header || !scrim) return;
    // Taller than the rail, to give the fade somewhere to happen. Applied
    // synchronously first: the scroll effect below hit-tests against this
    // height on mount, and a ResizeObserver's first callback is async.
    const apply = () => {
      scrim.style.height = `${header.offsetHeight + 26}px`;
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let frame = 0;
    let lastSurfaceCheckY = Number.NaN;
    const read = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      trackRef.current?.style.setProperty("--playhead", progress.toFixed(4));

      const line = window.scrollY + window.innerHeight * 0.35;
      let current = 0;
      SECTIONS.forEach((section, i) => {
        const el = document.getElementById(section.id);
        if (el && el.offsetTop <= line) current = i;
      });
      setActive(current);

      // Match the scrim to whatever is directly beneath the rail. Both the
      // scrim and the rail are pointer-events: none, so they don't hit-test
      // themselves here. elementFromPoint forces layout, so it runs every 24px
      // of travel rather than every frame — section boundaries are hundreds of
      // pixels apart and the colour cross-fades anyway.
      const scrim = scrimRef.current;
      if (scrim && !(Math.abs(window.scrollY - lastSurfaceCheckY) < 24)) {
        lastSurfaceCheckY = window.scrollY;
        const below = document.elementFromPoint(8, scrim.offsetHeight - 20);
        const surface = below?.closest<HTMLElement>("[data-surface]");
        if (surface) scrim.style.background = getComputedStyle(surface).backgroundColor;
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const jump = useCallback((id: string) => scrollToSection(id), []);

  return (
    <>
      <div className={styles.scrim} ref={scrimRef} aria-hidden="true" />
      <header className={styles.rail} ref={headerRef} aria-label="Session transport">
        <div className={styles.row}>
          <a
            href="#count-in"
            className={styles.mark}
            onClick={(event) => {
              event.preventDefault();
              jump("count-in");
            }}
          >
            Layaa
          </a>

          <div className={styles.meters}>
            <span className={`${styles.counter} machine`} ref={counterRef} aria-hidden="true">
              001.1.1
            </span>
            <span className={`${styles.bpm} machine`}>
              {bpm.toFixed(1)}
              <em>bpm</em>
            </span>
          </div>

          <div className={styles.strip} aria-hidden="true">
            {STEPS.map((i) => (
              <i key={i} data-beat={i % 4 === 0 ? "1" : undefined} />
            ))}
            <span className={styles.step} ref={stepRef} />
          </div>

          <button
            type="button"
            className={styles.sound}
            onClick={toggleSound}
            aria-pressed={sound}
            data-on={sound ? "1" : undefined}
            title={
              soundBlocked
                ? "Your browser would not start audio"
                : sound
                  ? "Turn the click track off"
                  : "Turn the click track on — a soft click on every beat"
            }
          >
            <span className={styles.soundDot} data-on={sound ? "1" : undefined} />
            <span className={styles.soundLabel}>
              Click
              <em>{soundBlocked ? "blocked" : sound ? "on" : "off"}</em>
            </span>
          </button>
        </div>

        <nav className={styles.track} ref={trackRef} aria-label="Sections">
          <div className={styles.progress} />
          {SECTIONS.map((section, i) => (
            <button
              key={section.id}
              type="button"
              className={styles.marker}
              style={{ left: `${(i / (SECTIONS.length - 1)) * 100}%` }}
              data-active={i === active ? "1" : undefined}
              onClick={() => jump(section.id)}
              aria-current={i === active ? "true" : undefined}
            >
              <span className={styles.markerTick} />
              <span className={`${styles.markerLabel} machine`}>
                {section.index}
                <em>{section.label}</em>
              </span>
              <span className="sr-only">{`Go to ${section.index} — ${section.label}`}</span>
            </button>
          ))}
        </nav>
      </header>
    </>
  );
}
