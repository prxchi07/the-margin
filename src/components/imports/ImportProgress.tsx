"use client";

import { useEffect, useState } from "react";
import type { ImportJob } from "@/lib/importJobs";

/*
  "Reading your syllabus… 23s": a ticking count, so a slow AI answer feels
  like progress instead of a frozen screen. The note under it explains that
  you can leave the page.
*/
export function useElapsedSeconds(startedAt: number): number {
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    // Time is read in the timer callback (not during render), which React allows
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return Math.max(0, Math.round((now - startedAt) / 1000));
}

export default function ImportProgress({ job, what }: { job: ImportJob; what: string }) {
  const seconds = useElapsedSeconds(job.startedAt);
  const stage = seconds < 3 ? "Uploading" : seconds < 45 ? "The AI is reading" : "Still reading (big or busy)";
  return (
    <div className="py-6 text-center">
      <p className="font-hand text-2xl text-accent">
        {stage} your {what}… {seconds}s
      </p>
      <p className="mt-1 text-xs text-text-muted">
        {job.fileName} · you can switch pages: it keeps going, and a note tells you when it&apos;s ready.
      </p>
    </div>
  );
}
