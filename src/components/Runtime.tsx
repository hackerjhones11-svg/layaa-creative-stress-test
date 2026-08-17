"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { clock } from "@/lib/clock";
import { clickTrack } from "@/lib/audio";
import { useBpm, useReducedMotion } from "@/lib/hooks";

type RuntimeValue = {
  bpm: number;
  setBpm: (bpm: number) => void;
  sound: boolean;
  toggleSound: () => void;
  /** True when the browser refused to start audio, so the UI can say so. */
  soundBlocked: boolean;
  reducedMotion: boolean;
};

const RuntimeContext = createContext<RuntimeValue | null>(null);

export function useRuntime() {
  const value = useContext(RuntimeContext);
  if (!value) throw new Error("useRuntime must be used inside <Runtime>");
  return value;
}

export function Runtime({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const bpm = useBpm();
  const [sound, setSound] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);

  // Start the one loop that drives the site.
  useEffect(() => {
    clock.start();
    return () => clock.stop();
  }, []);

  // Reduced motion stops the clock — unless the visitor has asked for the
  // click track, in which case it keeps running behind a frozen page so they
  // still get the beat without the motion.
  useEffect(() => {
    clock.setVisuals(!reducedMotion);
    clock.setAutonomous(!reducedMotion || sound);
  }, [reducedMotion, sound]);

  // A backgrounded tab shouldn't burn a frame budget it can't paint.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) clock.stop();
      else clock.start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // The click track, when the visitor has asked for it.
  useEffect(() => {
    if (!sound) return;
    let lastBeat = -1;
    return clock.onTick(({ position }) => {
      const beat = Math.floor(position);
      if (beat === lastBeat) return;
      lastBeat = beat;
      clickTrack.click(beat % 4 === 0 ? "downbeat" : "click");
    });
  }, [sound]);

  const setBpm = useCallback((next: number) => clock.setBpm(next), []);

  /**
   * Audio only ever starts from this gesture, and the control only claims to
   * be on once the browser has actually handed us a running context — if it
   * refuses, the toggle stays off and says so rather than lying.
   */
  const toggleSound = useCallback(() => {
    if (clickTrack.enabled) {
      clickTrack.disable();
      setSound(false);
      return;
    }
    void clickTrack.enable().then((ok) => {
      setSound(ok);
      setSoundBlocked(!ok);
    });
  }, []);

  const value = useMemo<RuntimeValue>(
    () => ({ bpm, setBpm, sound, toggleSound, soundBlocked, reducedMotion }),
    [bpm, setBpm, sound, toggleSound, soundBlocked, reducedMotion],
  );

  return <RuntimeContext.Provider value={value}>{children}</RuntimeContext.Provider>;
}
