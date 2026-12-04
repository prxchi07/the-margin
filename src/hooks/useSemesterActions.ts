"use client";

import { doc, writeBatch } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFlashcards } from "@/hooks/useFlashcards";
import { useGradeSettings, useSemesters, useSubjects, useTasks } from "@/hooks/useStudyData";
import { withPastSemester } from "@/lib/semesters";

const BATCH_LIMIT = 400;

export type NewSemesterPlan = {
  endingName: string;
  newName: string;
  sgpa: number | null; // null = don't add it to the CGPA list
  credits: number;
  archiveTaskIds: string[];
  archiveDeckIds: string[];
};

/*
  Starting and reopening semesters. Order matters: first label everything,
  and only at the very end switch "current", so a failure halfway changes
  nothing you can see.
*/
export function useSemesterActions() {
  const { user } = useAuth();
  const { semesters } = useSemesters();
  const { subjects } = useSubjects();
  const { tasks, archivedTasks } = useTasks();
  const { allDecks } = useFlashcards();
  const { gradeSettings } = useGradeSettings();

  async function commit(writes: ((batch: ReturnType<typeof writeBatch>) => void)[]) {
    const db = getDb();
    for (let start = 0; start < writes.length; start += BATCH_LIMIT) {
      const batch = writeBatch(db);
      writes.slice(start, start + BATCH_LIMIT).forEach((write) => write(batch));
      await batch.commit();
    }
  }

  async function startNewSemester(plan: NewSemesterPlan): Promise<void> {
    if (!user) return;
    const db = getDb();
    const at = (name: string, id: string) => doc(db, "users", user.uid, name, id);
    const ending = semesters.current;
    const now = new Date().toISOString();
    const newId = `sem-${crypto.randomUUID().slice(0, 8)}`;

    // 1. Label this semester's subjects, tasks and decks (nothing is hidden yet)
    await commit([
      ...subjects.filter((s) => !s.semesterId).map((s) => (batch: ReturnType<typeof writeBatch>) => batch.update(at("subjects", s.id), { semesterId: ending })),
      ...tasks.filter((t) => plan.archiveTaskIds.includes(t.id)).map((t) => (batch: ReturnType<typeof writeBatch>) => batch.update(at("tasks", t.id), { archivedIn: ending })),
      ...allDecks.filter((d) => plan.archiveDeckIds.includes(d.id)).map((d) => (batch: ReturnType<typeof writeBatch>) => batch.update(at("decks", d.id), { archivedIn: ending })),
    ]);

    // 2. Save the result for the CGPA, then 3. switch (one batch: both or neither)
    const batch = writeBatch(db);
    if (plan.sgpa !== null && plan.credits > 0) {
      const past = withPastSemester(gradeSettings.pastSemesters ?? [], { id: ending, label: plan.endingName, sgpa: Math.round(plan.sgpa * 100) / 100, credits: plan.credits });
      batch.set(at("settings", "grades"), { pastSemesters: past }, { merge: true });
    }
    const list = [
      ...semesters.list.filter((s) => s.id !== ending),
      { id: ending, name: plan.endingName, startedAt: semesters.list.find((s) => s.id === ending)?.startedAt ?? subjects.map((s) => s.createdAt).sort()[0] ?? now, endedAt: now },
      { id: newId, name: plan.newName, startedAt: now, endedAt: null },
    ];
    batch.set(at("settings", "semesters"), { current: newId, list });
    await batch.commit();
  }

  /** Go back to an earlier semester (if you started the new one too early). Its CGPA entry is removed, because it's current again. */
  async function reopen(semesterId: string): Promise<void> {
    if (!user) return;
    const db = getDb();
    const batch = writeBatch(db);
    batch.set(doc(db, "users", user.uid, "settings", "grades"), { pastSemesters: (gradeSettings.pastSemesters ?? []).filter((s) => s.id !== semesterId) }, { merge: true });
    batch.set(doc(db, "users", user.uid, "settings", "semesters"), {
      current: semesterId,
      list: semesters.list.map((s) => (s.id === semesterId ? { ...s, endedAt: null } : s.id === semesters.current ? { ...s, endedAt: s.endedAt ?? new Date().toISOString() } : s)),
    });
    await batch.commit();
  }

  /** Bring an archived task or deck back to the current semester. */
  async function unarchive(kind: "tasks" | "decks", id: string): Promise<void> {
    if (!user) return;
    const { deleteField } = await import("firebase/firestore");
    const batch = writeBatch(getDb());
    batch.update(doc(getDb(), "users", user.uid, kind, id), { archivedIn: deleteField() });
    await batch.commit();
  }

  return { startNewSemester, reopen, unarchive, archivedTasks };
}
