"use client";

import { useSyncExternalStore } from "react";
import type { User } from "firebase/auth";
import { apiHeaders } from "@/lib/firebase";
import { streamFetch } from "@/lib/streamFetch";
import { shrinkImage } from "@/lib/shrinkImage";

/*
  Import jobs live HERE, outside any page, so an import keeps running when you
  switch pages. (Before, the upload belonged to the Subjects page: leaving the
  page threw the answer away — after it had already used an AI request.)

  A tiny store: the current job per kind, plus a list of listeners that React
  re-renders when a job changes (useSyncExternalStore, like useLocalStorage).
*/

export type ImportKind = "syllabus" | "timetable" | "note";
export type ImportJob = {
  kind: ImportKind;
  fileName: string;
  targetId?: string; // syllabus only: the subject it was started from (none = the app works it out)
  startedAt: number;
  status: "running" | "done" | "error";
  result?: unknown; // the route's JSON answer when done
  error?: string;
};

const routes: Record<ImportKind, string> = {
  syllabus: "/api/import-syllabus",
  timetable: "/api/import-timetable",
  note: "/api/extract-text",
};

let jobs: Partial<Record<ImportKind, ImportJob>> = {};
const listeners = new Set<() => void>();

function setJob(kind: ImportKind, job: ImportJob | undefined) {
  jobs = { ...jobs, [kind]: job }; // a NEW object, so React sees the change
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The current job of one kind (re-renders when it changes). */
export function useImportJob(kind: ImportKind): ImportJob | undefined {
  return useSyncExternalStore(subscribe, () => jobs[kind], () => undefined);
}

/** All jobs (for the app-wide status note). */
export function useImportJobs(): Partial<Record<ImportKind, ImportJob>> {
  return useSyncExternalStore(subscribe, () => jobs, () => jobs);
}

/** Is anything being read, or waiting to be reviewed? (A reload would lose it.) */
export function anyImportJob(): boolean {
  return Object.values(jobs).some((job) => job !== undefined && job.status !== "error");
}

export function clearImportJob(kind: ImportKind) {
  setJob(kind, undefined);
}

/** Let the app work out the subject after all (the file turned out to be about another one). */
export function dropImportTarget(kind: ImportKind) {
  const job = jobs[kind];
  if (job) setJob(kind, { ...job, targetId: undefined });
}

/** Start an upload; it carries on even if the page that started it goes away. */
export async function startImport(kind: ImportKind, file: File, user: User, targetId?: string): Promise<void> {
  if (jobs[kind]?.status === "running") return; // one at a time per kind
  setJob(kind, { kind, fileName: file.name, targetId, startedAt: Date.now(), status: "running" });
  try {
    const upload = await shrinkImage(file);
    const body = new FormData();
    body.append("file", upload);
    const response = await streamFetch(routes[kind], { method: "POST", headers: await apiHeaders(user, false), body });
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) throw new Error(data.error ?? "Import failed. Try again.");
    setJob(kind, { kind, fileName: file.name, targetId, startedAt: jobs[kind]?.startedAt ?? Date.now(), status: "done", result: data });
  } catch (error) {
    setJob(kind, {
      kind,
      fileName: file.name,
      targetId,
      startedAt: jobs[kind]?.startedAt ?? Date.now(),
      status: "error",
      error: error instanceof Error ? error.message : "Import failed. Try again.",
    });
  }
}
