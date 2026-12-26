import { useEffect, useRef, useState } from "react";
import { swipeDirection } from "./mobileCalendar";

const SLIDE_MS = 160;

/** Vuốt ngang trên phần tử gắn `ref` để chuyển kỳ; nội dung trượt theo ngón tay. */
export function useSwipe(onStep: (direction: -1 | 1) => void) {
  const [el, ref] = useState<HTMLElement | null>(null);
  const step = useRef(onStep);
  step.current = onStep;

  useEffect(() => {
    if (!el) return;
    let start: { x: number; y: number; at: number } | null = null;
    let axis: "x" | "y" | null = null;
    let timer = 0;
    const duration = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : SLIDE_MS);
    const move = (x: number, animate: boolean) => {
      el.style.transition = animate ? `transform ${duration()}ms ease-out` : "none";
      el.style.transform = x ? `translateX(${x}px)` : "";
    };
    const onStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      start = touch && e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY, at: Date.now() } : null;
      axis = null;
    };
    const onMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!start || !touch) return;
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      if (e.touches.length > 1) {
        start = null;
        move(0, true);
        return;
      }
      if (!axis) {
        if (Math.hypot(dx, dy) < 10) return;
        axis = Math.abs(dx) > Math.abs(dy) * 1.3 ? "x" : "y";
      }
      if (axis !== "x") return;
      e.preventDefault();
      move(dx, false);
    };
    const onEnd = (e: TouchEvent) => {
      const touch = e.changedTouches[0];
      if (!start || !touch || axis !== "x") return;
      const width = el.clientWidth;
      const direction =
        e.type === "touchcancel"
          ? 0
          : swipeDirection(touch.clientX - start.x, touch.clientY - start.y, width, Date.now() - start.at);
      start = null;
      if (!direction) {
        move(0, true);
        return;
      }
      move(-direction * width, true);
      timer = window.setTimeout(() => {
        step.current(direction);
        move(direction * width * 0.6, false);
        void el.offsetWidth;
        move(0, true);
      }, duration());
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [el]);

  return ref;
}
