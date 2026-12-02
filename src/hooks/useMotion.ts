"use client";

import { useSyncExternalStore } from "react";

/** Has the person asked their device for less movement? (true until we know) */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
}

let webgl: boolean | null = null; // checked once: every check makes a real (limited) WebGL context
export function hasWebGL(): boolean {
  if (webgl === null) {
    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
      webgl = context !== null;
      context?.getExtension("WEBGL_lose_context")?.loseContext(); // give it back straight away
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
