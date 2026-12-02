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
import type { BoardItem, LogEntry, Note, PracticeLog, Reading } from "@/lib/blocks";
import type { MoodEntry } from "@/lib/mood";
import type { Page } from "@/lib/pages";
import type { GradeSettings } from "@/lib/grades";
import type { SavedChat } from "@/lib/aiChat";
import { DEFAULT_GRADE_SETTINGS } from "@/lib/grades";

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

// ----- Phase 4 building blocks. Edits use update (merge) so two quick edits
// to different fields of the same item can't undo each other. -----

export function useNotes() {
  const { items, loading, save, update, remove } = useUserCollection<Note>("notes");
  return { notes: items, loading, addNote: save, updateNote: update, deleteNote: remove };
}

export function usePages() {
  const { items, loading, save, update, remove } = useUserCollection<Page>("pages");
  return { pages: items, loading, addPage: save, updatePage: update, deletePage: remove };
}

export function useMoods() {
  const { items, loading, save } = useUserCollection<MoodEntry>("moods");
  return { moods: items, loading, saveMood: save };
}

export function usePractice() {
  const { items, loading, save, remove } = useUserCollection<PracticeLog>("practice");
  return { logs: items, loading, addLog: save, deleteLog: remove };
}

export function useBoard() {
  const { items, loading, save, update, remove } = useUserCollection<BoardItem>("board");
  return { items, loading, addItem: save, updateItem: update, deleteItem: remove };
}

export function useReadings() {
  const { items, loading, save, update, remove } = useUserCollection<Reading>("readings");
  return { readings: items, loading, addReading: save, updateReading: update, deleteReading: remove };
}

export function useLogbook() {
  const { items, loading, save, remove } = useUserCollection<LogEntry>("logbook");
  return { entries: items, loading, addEntry: save, deleteEntry: remove };
}

export function useGradeSettings() {
  const { value, loading, update } = useUserDoc<GradeSettings>("grades", DEFAULT_GRADE_SETTINGS);
  return { gradeSettings: value, loading, updateGradeSettings: update };
}

export type Holiday = { id: string; date: string; label: string };
export type CalendarSettings = { holidays: Holiday[]; planPerDay: number };

export function useCalendarSettings() {
  const { value, loading, update } = useUserDoc<CalendarSettings>("calendar", { holidays: [], planPerDay: 4 });
  return { calendar: value, loading, updateCalendar: update };
}

export function useChats() {
  const { items, loading, save, remove } = useUserCollection<SavedChat>("chats");
  return { chats: items, loading, saveChat: save, deleteChat: remove };
}
