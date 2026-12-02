"use client";

import { useEffect } from "react";

/*
  3D tilt for any element with the class "tilt-card": it leans towards the
  mouse, like a card in your hand. ONE listener for the whole page (event
  delegation) instead of a wrapper around every card. Skipped for touch
  screens and "reduce motion". Renders nothing.
*/
export default function TiltLayer() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover)").matches) return; // phones: no mouse to follow
    let current: HTMLElement | null = null;

    function reset(element: HTMLElement | null) {
      element?.style.setProperty("--rx", "0deg");
      element?.style.setProperty("--ry", "0deg");
    }
    function onMove(event: PointerEvent) {
      const card = (event.target as HTMLElement | null)?.closest<HTMLElement>(".tilt-card") ?? null;
      if (card !== current) {
        reset(current);
        current = card;
      }
      if (!card) return;
      const box = card.getBoundingClientRect();
      // -0.5 … 0.5 across the card, turned into up to ±8 degrees
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      card.style.setProperty("--ry", `${x * 10}deg`);
      card.style.setProperty("--rx", `${-y * 10}deg`);
    }
    document.addEventListener("pointermove", onMove);
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
  return null;
}
