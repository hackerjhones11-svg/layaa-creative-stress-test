"use client";

import { useEffect, useRef } from "react";
import { useFinePointer } from "@/lib/hooks";
import styles from "./Cursor.module.css";

/**
 * A marker rather than a replacement cursor: a square that pulses with the
 * clock, opens up over anything interactive, and names the gesture. Mounted
 * only for fine pointers, and only from JavaScript — so a page without JS
 * keeps the system cursor.
 */
export function Cursor() {
  const finePointer = useFinePointer();
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!finePointer) return;
    const root = document.documentElement;
    root.dataset.cursor = "custom";

    const el = ref.current;
    if (!el) return;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const current = { ...target };
    let frame = 0;
    let label = "";

    const render = () => {
      current.x += (target.x - current.x) * 0.28;
      current.y += (target.y - current.y) * 0.28;
      el.style.transform = `translate3d(${current.x}px, ${current.y}px, 0)`;
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    const onMove = (event: PointerEvent) => {
      target.x = event.clientX;
      target.y = event.clientY;

      const hit = (event.target as Element | null)?.closest?.(
        "[data-cursor], a, button, input, [role='button']",
      ) as HTMLElement | null;
      const next = hit ? (hit.dataset.cursor ?? " ") : "";
      if (next !== label) {
        label = next;
        el.dataset.active = hit ? "1" : "";
        if (labelRef.current) labelRef.current.textContent = next.trim();
      }
    };

    const onDown = () => (el.dataset.pressed = "1");
    const onUp = () => (el.dataset.pressed = "");
    const onLeave = () => (el.style.opacity = "0");
    const onEnter = () => (el.style.opacity = "1");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("pointerenter", onEnter);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("pointerenter", onEnter);
      delete root.dataset.cursor;
    };
  }, [finePointer]);

  if (!finePointer) return null;

  return (
    <div className={styles.cursor} ref={ref} aria-hidden="true">
      <span className={styles.box} />
      <span className={styles.label} ref={labelRef} />
    </div>
  );
}
