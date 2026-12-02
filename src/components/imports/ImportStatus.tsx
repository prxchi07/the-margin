"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { ImportJob, ImportKind } from "@/lib/importJobs";
import { useImportJobs } from "@/lib/importJobs";
import { useElapsedSeconds } from "./ImportProgress";

// Where each kind of import is reviewed
const reviewPage: Record<ImportKind, { href: string; label: string }> = {
  syllabus: { href: "/subjects", label: "syllabus" },
  timetable: { href: "/attendance", label: "timetable" },
  note: { href: "/notes", label: "document" },
};

/*
  A small sticky note in the corner while an import runs on another page:
  "Reading your syllabus… 23s", then "Syllabus ready — review it →".
  Hidden on the page where the import is shown in full.
  Also warns before closing the tab while an upload is running.
*/
export default function ImportStatus() {
  const jobs = useImportJobs();
  const pathname = usePathname();
  const running = Object.values(jobs).some((job) => job?.status === "running");

  useEffect(() => {
    if (!running) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault(); // the browser asks "Leave site?"
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  // Hidden on the page that shows the import in full
  const visible = (Object.values(jobs).filter(Boolean) as ImportJob[]).filter((job) => pathname !== reviewHref(job));
  if (visible.length === 0) return null;
  return (
    <div className="fixed bottom-20 right-4 z-20 flex flex-col gap-2 md:bottom-4">
      {visible.map((job) => (
        <JobNote key={job.kind} job={job} />
      ))}
    </div>
  );
}

/** A syllabus started inside a subject is reviewed on that subject's page. */
function reviewHref(job: ImportJob): string {
  return job.targetId ? `/subjects/${job.targetId}` : reviewPage[job.kind].href;
}

function JobNote({ job }: { job: ImportJob }) {
  const seconds = useElapsedSeconds(job.startedAt);
  const page = reviewPage[job.kind];
  return (
    <div className="sticky-note max-w-64 -rotate-1 px-4 py-2 text-sm" role="status">
      {job.status === "running" && <p className="font-hand text-xl leading-tight">reading your {page.label}… {seconds}s</p>}
      {job.status === "done" && (
        <Link href={reviewHref(job)} className="font-hand text-xl leading-tight underline">
          {page.label} ready — review it →
        </Link>
      )}
      {job.status === "error" && (
        <Link href={reviewHref(job)} className="font-hand text-xl leading-tight underline">
          {page.label} import failed — see why →
        </Link>
      )}
    </div>
  );
}
