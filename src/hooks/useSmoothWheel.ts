import { useEffect, type RefObject } from "react";

/**
 * Aplica deslizamento suave (inércia leve estilo macOS/Linear) na roda do mouse
 * dentro de um container rolável. Roda rAF apenas enquanto está deslizando (0% CPU parado).
 */
export function useSmoothWheel(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return;

    let targetScroll = el.scrollTop;
    let currentScroll = el.scrollTop;
    let rafId: number | null = null;

    const animate = () => {
      const diff = targetScroll - currentScroll;
      if (Math.abs(diff) < 0.4) {
        el.scrollTop = targetScroll;
        currentScroll = targetScroll;
        rafId = null;
        return;
      }
      currentScroll += diff * 0.16;
      el.scrollTop = currentScroll;
      rafId = window.requestAnimationFrame(animate);
    };

    const onWheel = (e: WheelEvent) => {
      if (el.scrollHeight <= el.clientHeight) return;
      e.preventDefault();
      const maxScroll = el.scrollHeight - el.clientHeight;
      if (rafId === null) {
        currentScroll = el.scrollTop;
        targetScroll = el.scrollTop;
      }
      targetScroll = Math.max(0, Math.min(maxScroll, targetScroll + e.deltaY * 0.85));
      if (rafId === null) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [ref, enabled]);
}
