"use client";

import { useEffect } from "react";
import { useProfile } from "@/hooks/useStudyData";
import { themeFor } from "@/config/themes";
import { useLook } from "@/hooks/useLook";

/*
  Puts your THEME and your look's PALETTE on the <html> tag (data-theme, data-palette).
  globals.css has colour values for each theme and each palette, so every page
  follows both. Also draws the theme's background effect and the field's
  texture: purely decorative, hidden from screen readers.
*/
export default function ThemeApplier() {
  const { profile, loading } = useProfile();
  const theme = profile.theme;
  const { skin } = useLook();
  const palette = skin.palette;

  useEffect(() => {
    if (loading) return;
    const root = document.documentElement; // the <html> element
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    root.setAttribute("data-palette", palette);
  }, [theme, palette, loading]);

  if (loading) return null;
  const backdrop = themeFor(theme).backdrop;
  return (
    <>
      <div className="field-backdrop" data-backdrop={skin.backdrop} aria-hidden="true" />
      {backdrop !== "none" && <div className={`theme-layer theme-${backdrop}-layer`} aria-hidden="true" />}
    </>
  );
}
