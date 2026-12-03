"use client";

import { doc, increment, writeBatch } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { moveToTrash } from "@/lib/trashStore";
import { useAuth } from "@/components/auth/AuthProvider";
import type { AttendanceRecord } from "@/lib/attendance";
import { countsFor } from "@/lib/attendance";
import type { Subject } from "@/lib/subjects";
import type { TimetableSlot } from "@/lib/timetable";

/*
  Writes that must keep the attendance RECORDS and the subject's COUNTERS
  in sync. Each one is a batch: Firestore applies all of its writes or none.

  The counters change with increment(n): Firestore adds n on its own
  servers. If you mark attendance on your laptop and phone at the same
  moment, both increments count — no "lost update". (Reading the number,
  adding 1 and saving it back could lose one of them.)
*/
export function useAttendanceActions() {
  const { user } = useAuth();

  /**
   * Mark a class. `previous` is the existing record with the same id, if
   * any (re-marking a timetable class), so its old counts are undone first.
   */
  async function markAttendance(
    record: Omit<AttendanceRecord, "createdAt">,
    previous: AttendanceRecord | null,
  ) {
    if (!user) return;
    const db = getDb();
    const before = previous ? countsFor(previous.status) : { attended: 0, total: 0 };
    const after = countsFor(record.status);

    const batch = writeBatch(db);
    batch.set(doc(db, "users", user.uid, "attendance", record.id), {
      ...record,
      createdAt: previous?.createdAt ?? new Date().toISOString(),
    });
    batch.update(doc(db, "users", user.uid, "subjects", record.subjectId), {
      attended: increment(after.attended - before.attended),
      totalClasses: increment(after.total - before.total),
    });
    await batch.commit();
  }

  /** Remove one record and take its counts back off the subject. */
  async function deleteRecord(record: AttendanceRecord) {
    if (!user) return;
    const db = getDb();
    const counts = countsFor(record.status);
    const batch = writeBatch(db);
    batch.delete(doc(db, "users", user.uid, "attendance", record.id));
    batch.update(doc(db, "users", user.uid, "subjects", record.subjectId), {
      attended: increment(-counts.attended),
      totalClasses: increment(-counts.total),
    });
    await batch.commit();
  }

  /** Move a subject to the trash together with its attendance records and timetable slots. */
  async function deleteSubject(subject: Subject, records: AttendanceRecord[], slots: TimetableSlot[]) {
    if (!user) return;
    await moveToTrash(user.uid, [
      { collection: "subjects", id: subject.id, data: subject },
      ...records.filter((r) => r.subjectId === subject.id).map((r) => ({ collection: "attendance", id: r.id, data: r })),
      ...slots.filter((s) => s.subjectId === subject.id).map((s) => ({ collection: "timetable", id: s.id, data: s })),
    ]);
  }

  return { markAttendance, deleteRecord, deleteSubject };
}
