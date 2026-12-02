"use client";

import { useMemo } from "react";
import { resolveLook } from "@/lib/look";
import { useProfile } from "./useStudyData";

/** Your look (field + branch + your own choices). Every page uses this, so they all agree. */
export function useLook() {
  const { profile } = useProfile();
  const { field, branch, look, theme } = profile;
  // useMemo = only work it out again when one of these values changes
  return useMemo(() => resolveLook({ field, branch, look, theme }), [field, branch, look, theme]);
}
