"use client";

import { useUserCollection } from "@/hooks/useUserCollection";
import { useUserDoc } from "@/hooks/useUserDoc";
import type { Task } from "@/lib/tasks";
import type { FocusSession, TimerSettings } from "@/lib/timer";
import { DEFAULT_TIMER_SETTINGS } from "@/lib/timer";
import type { Profile } from "@/lib/profile";
import type { Subject } from "@/lib/subjects";
import type { TimetableSlot } from "@/lib/timetable";
import type { AttendanceRecord } from "@/lib/attendance";
import { DEFAULT_PROFILE } from "@/lib/profile";

/*
  Named hooks for each kind of data, so components say what they want
  ("tasks") instead of where it lives (Firestore paths).
*/

export function useTasks() {
  const { items, loading, save, remove } = useUserCollection<Task>("tasks");
  return { tasks: items, loading, saveTask: save, deleteTask: remove };
}

export function useFocusSessions() {
  const { items, loading, save } = useUserCollection<FocusSession>("focusSessions");
  return { sessions: items, loading, addSession: save };
}

export function useSubjects() {
  const { items, loading, save, update } = useUserCollection<Subject>("subjects");
  // Creating uses save (whole new doc). Editing uses update (only the changed
  // fields), so an edit can never overwrite the attendance counters.
  return { subjects: items, loading, addSubject: save, updateSubject: update };
}

export function useTimetable() {
  const { items, loading, save, remove } = useUserCollection<TimetableSlot>("timetable");
  return { slots: items, loading, addSlot: save, deleteSlot: remove };
}

export function useAttendanceRecords() {
  const { items, loading } = useUserCollection<AttendanceRecord>("attendance");
  return { records: items, loading };
}

export function useProfile() {
  const { value, loading, save, update } = useUserDoc<Profile>("profile", DEFAULT_PROFILE);
  return { profile: value, loading, saveProfile: save, updateProfile: update };
}

export function useTimerSettings() {
  const { value, loading, save } = useUserDoc<TimerSettings>("timer", DEFAULT_TIMER_SETTINGS);
  return { settings: value, loading, saveSettings: save };
}
