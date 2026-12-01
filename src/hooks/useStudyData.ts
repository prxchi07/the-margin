"use client";

import { useUserCollection } from "@/hooks/useUserCollection";
import { useUserDoc } from "@/hooks/useUserDoc";
import type { Task } from "@/lib/tasks";
import type { FocusSession, TimerSettings } from "@/lib/timer";
import { DEFAULT_TIMER_SETTINGS } from "@/lib/timer";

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

export function useTimerSettings() {
  const { value, loading, save } = useUserDoc<TimerSettings>("timer", DEFAULT_TIMER_SETTINGS);
  return { settings: value, loading, saveSettings: save };
}
