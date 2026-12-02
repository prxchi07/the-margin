"use client";

import { useEffect, useEffectEvent } from "react";
import { useAttendanceRecords, useCalendarSettings, useSubjects, useTimetable } from "@/hooks/useStudyData";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { classesToMark } from "@/lib/reminders";
import { todayKey } from "@/lib/dates";
import { slotRecordId } from "@/lib/timetable";

export const REMINDERS_KEY = "studyhub.classReminders"; // device-only setting (notification permission is per device)

/*
  Class reminders: when a class in your timetable ends and isn't marked,
  show a notification "Did you attend DBMS?". Tapping it opens the front
  page, where the class is waiting to be marked.

  Limits (honest version): this runs while The Margin is open or installed and
  still alive in the background. Reminders with the app fully closed need
  "push" from a server (Firebase Cloud Messaging + a scheduled job) — a
  deploy-time step. Renders nothing.
*/
export default function ClassReminders() {
  const [enabled] = useLocalStorage<boolean>(REMINDERS_KEY, false);
  const [notified, setNotified] = useLocalStorage<string[]>("studyhub.notifiedClasses", []);
  const { slots } = useTimetable();
  const { records } = useAttendanceRecords();
  const { subjects } = useSubjects();
  const { calendar } = useCalendarSettings();

  // Runs every minute; useEffectEvent always sees the latest data without restarting the timer
  const check = useEffectEvent(async () => {
    if (!enabled || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const now = new Date();
    const today = todayKey();
    const due = classesToMark(slots, records, subjects.map((s) => s.id), today, now.getHours() * 60 + now.getMinutes(), (calendar.holidays ?? []).map((h) => h.date));
    const fresh = due.filter((slot) => !notified.includes(slotRecordId(today, slot.id)));
    if (fresh.length === 0) return;
    const registration = await navigator.serviceWorker?.ready;
    for (const slot of fresh) {
      const subject = subjects.find((s) => s.id === slot.subjectId);
      await registration?.showNotification(`Did you attend ${subject?.name ?? "class"}?`, {
        body: "Tap to mark it in The Margin.",
        tag: slotRecordId(today, slot.id), // the same class never shows twice
        data: { url: "/" },
      });
    }
    // Remember today's notified classes only (older ids aren't needed)
    setNotified([...notified.filter((id) => id.startsWith(today)), ...fresh.map((slot) => slotRecordId(today, slot.id))]);
  });

  useEffect(() => {
    if (!enabled || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch((error) => console.error("Service worker failed:", error));
    void check();
    const timer = window.setInterval(() => void check(), 60_000);
    return () => window.clearInterval(timer);
  }, [enabled]);

  return null;
}
