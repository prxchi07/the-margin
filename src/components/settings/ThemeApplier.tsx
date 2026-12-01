"use client";

import { useEffect } from "react";
import { useProfile } from "@/hooks/useStudyData";

/*
  Puts the user's light/dark choice on the <html> tag as data-theme.
  globals.css already has values for [data-theme="light"] and
  [data-theme="dark"]; with no attribute, the device setting decides.
  Renders nothing — it only has this side effect.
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

  return null;
}
