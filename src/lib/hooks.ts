"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { DEFAULT_BPM, clock, type Tick } from "./clock";

/**
 * Media queries as an external store, so there is no render-then-correct flash
 * and no setState inside an effect.
 */
function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
export const useFinePointer = () => useMediaQuery("(pointer: fine)");

/** Per-frame callback from the single site clock. */
export function useTick(fn: (tick: Tick) => void, enabled = true) {
  const latest = useRef(fn);

  // Assigned in an effect, never during render — ticks arrive on rAF, which is
  // always after effects have flushed.
  useEffect(() => {
    latest.current = fn;
  });

  useEffect(() => {
    if (!enabled) return;
    return clock.onTick((tick) => latest.current(tick));
  }, [enabled]);
}

/** Current tempo, for anything that renders a readout. */
export function useBpm() {
  return useSyncExternalStore(
    (onChange) => clock.onBpm(onChange),
    () => clock.currentBpm,
    () => DEFAULT_BPM,
  );
}

/**
 * Tier 2. Scroll arms the elements; the clock fires them on the next eighth
 * note, staggered by sixteenths. Reveals land on the grid rather than wherever
 * the scroll happened to stop — which is what stops this reading as the usual
 * fade-in-on-scroll.
 */
export function useQuantizedReveal<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { stagger = 0.25, threshold = 0.12 }: { stagger?: number; threshold?: number } = {},
) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-arm]"));
    if (!targets.length) return;

    let cancel: (() => void) | undefined;

    const fire = () => {
      targets.forEach((el, i) => {
        const group = Number(el.dataset.armGroup ?? i);
        el.style.setProperty("--arm-delay", `${group * stagger * clock.beatMs}ms`);
        el.dataset.fired = "1";
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        cancel = clock.onNextDivision(2, fire);
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(root);
    return () => {
      observer.disconnect();
      cancel?.();
    };
  }, [ref, stagger, threshold]);
}

/**
 * Tracks whether an element is on screen. Canvases use this to stop drawing
 * when nobody is looking at them.
 */
export function useInView<T extends HTMLElement>(ref: RefObject<T | null>, margin = "20%") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: margin,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, margin]);
  return inView;
}

export type CanvasSize = { width: number; height: number };

/**
 * Canvas sizing that survives resize and device pixel ratio. Returns the size
 * in CSS pixels as state, so a component simply redraws in an effect keyed on
 * it — no callback ref to keep in sync during render.
 */
export function useCanvas(ref: RefObject<HTMLCanvasElement | null>): CanvasSize {
  const [size, setSize] = useState<CanvasSize>({ width: 0, height: 0 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      // Reassigning width/height clears the backing store, so only touch it
      // when the pixel size actually changed.
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      setSize((current) =>
        current.width === rect.width && current.height === rect.height
          ? current
          : { width: rect.width, height: rect.height },
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [ref]);

  return size;
}
