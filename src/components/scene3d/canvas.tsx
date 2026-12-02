"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useThree } from "@react-three/fiber";
import type { SceneColors } from "./kit";

/* Shared by every 3D canvas: the theme's colours, and a frame-rate limiter. */

const TOKENS = ["--field-1", "--field-2", "--field-3", "--accent", "--text", "--surface", "--surface-muted", "--border", "--screen-bg", "--danger", "--sticky"];

/*
  Read the colour tokens from the page, and read them again whenever the theme
  or field changes (a MutationObserver watches the <html> tag's attributes).
  useSyncExternalStore = "subscribe to something outside React".
*/
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-palette"] });
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", onChange);
  };
}
function readTokens(): string {
  const style = getComputedStyle(document.documentElement);
  return TOKENS.map((name) => style.getPropertyValue(name).trim()).join("|");
}

export function useSceneColors(): SceneColors {
  const raw = useSyncExternalStore(subscribe, readTokens, () => "");
  return useMemo(() => {
    const [field1, field2, field3, accent, text, surface, muted, border, screen, danger, sticky] = raw.split("|").map((v) => v || "#888888");
    return { field1, field2, field3, accent, text, surface, muted, border, screen, danger, sticky };
  }, [raw]);
}

const FRAMES_PER_SECOND = 30; // plenty for slow motion, and half the work of 60

// Asks for a new frame `fps` times a second (the canvas itself only draws when asked)
export function Ticker({ fps = FRAMES_PER_SECOND }: { fps?: number }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const id = window.setInterval(() => invalidate(), 1000 / fps);
    return () => window.clearInterval(id);
  }, [invalidate, fps]);
  return null;
}

