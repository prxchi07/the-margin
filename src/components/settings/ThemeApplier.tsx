"use client";

import { useEffect } from "react";
import { useProfile } from "@/hooks/useStudyData";
import { extrasFor } from "@/config/themes";

/*
  Puts the user's theme on the <html> tag as data-theme. globals.css has a
  set of colour values for each theme; with no attribute, the device's
  light/dark setting decides. Also draws the theme's background layer
  (rain, forest light) — purely decorative, hidden from screen readers.
*/
export default function ThemeApplier() {
  const { profile, loading } = useProfile();
  const theme = profile.theme;

  useEffect(() => {
    if (loading) return;
    const root = document.documentElement; // the <html> element
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  }, [theme, loading]);

  const backdrop = loading ? "none" : extrasFor(theme).backdrop;
  if (backdrop === "none") return null;
  return <div className={`theme-${backdrop}-layer`} aria-hidden="true" />;
}
