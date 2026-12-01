"use client";

import { useUserCollection } from "@/hooks/useUserCollection";
import { useUserDoc } from "@/hooks/useUserDoc";
import type { Task } from "@/lib/tasks";
import type { FocusSession, TimerSettings } from "@/lib/timer";
import { DEFAULT_TIMER_SETTINGS } from "@/lib/timer";
import type { Profile } from "@/lib/profile";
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

export function useProfile() {
  const { value, loading, save, update } = useUserDoc<Profile>("profile", DEFAULT_PROFILE);
  return { profile: value, loading, saveProfile: save, updateProfile: update };
}

export function useTimerSettings() {
  const { value, loading, save } = useUserDoc<TimerSettings>("timer", DEFAULT_TIMER_SETTINGS);
  return { settings: value, loading, saveSettings: save };
}
