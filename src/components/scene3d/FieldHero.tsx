"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import type { FieldSkin } from "@/config/fieldSkins";
import type { SceneData } from "@/lib/sceneData";

/*
  The front page's 3D scene, loaded carefully:
    - three.js is a separate download, only for the front page
    - that download starts as soon as this file runs, WHILE your data is still
      loading (waiting for the data first would leave a gap afterwards)
    - until the scene has drawn its first frame, the field's icons hold its place
    - it only animates while visible on screen (IntersectionObserver)
    - "reduce motion" → one still frame instead of animation
    - no WebGL on the device → a simple arrangement of the field's icons
*/
const loadScene = () => import("./FieldScene");
const FieldScene = dynamic(loadScene, { ssr: false, loading: () => null });

// Start downloading now, in the browser only. The second request (by dynamic)
// reuses this one. A failure here is ignored: dynamic will try again.
if (typeof window !== "undefined") loadScene().catch(() => {});

const noop = () => () => {};
function useReducedMotion(): boolean {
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
function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function FieldHero({ skin, data }: { skin: FieldSkin; data: SceneData }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [drawn, setDrawn] = useState(false); // true once the scene's first frame is on screen
  const reduced = useReducedMotion();
  const isClient = useSyncExternalStore(noop, () => true, () => false); // false while the server builds the page
  const webgl = useSyncExternalStore(noop, hasWebGL, () => false);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="relative h-52 w-full overflow-hidden sm:h-64" aria-hidden="true">
      {/* The field's objects as icons: a placeholder while the scene loads,
          and the permanent picture on devices without WebGL */}
      <div
        data-hero-placeholder
        className={`absolute inset-0 flex items-center justify-center gap-4 transition-opacity duration-500 ${drawn ? "opacity-0" : "opacity-60"}`}
        style={{ color: "var(--field-1)" }}
      >
        {skin.motifs.slice(0, 4).map((Icon, i) => (
          <Icon key={i} size={44 + (i % 2) * 18} strokeWidth={1.25} />
        ))}
      </div>
      {isClient && webgl && (
        <div className={`absolute inset-0 transition-opacity duration-500 ${drawn ? "opacity-100" : "opacity-0"}`}>
          <FieldScene scene={skin.scene} data={data} animate={visible && !reduced} onDrawn={() => setDrawn(true)} />
        </div>
      )}
    </div>
  );
}
