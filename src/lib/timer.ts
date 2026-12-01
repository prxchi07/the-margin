/*
  Focus timer logic — plain functions, no UI.

  Key idea: we DON'T count down by subtracting 1 every second. Browsers slow
  down timers in background tabs, so a counter would drift (a 25-minute
  session could take 27). Instead we store the moment the phase ENDS
  (endsAt, in milliseconds since 1970) and compute
      remaining = endsAt − now
  whenever we need it. That's always correct, even after a reload.
*/

export type Phase = "focus" | "shortBreak" | "longBreak";
export type TimerStatus = "idle" | "running" | "paused";

export type TimerSettings = {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number; // every Nth focus session earns a long break
  chime: boolean; // play a sound when a phase ends
};

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  chime: true,
};

export type TimerState = {
  phase: Phase;
  status: TimerStatus;
  durationMs: number; // full length of the current phase
  remainingMs: number; // time left when the timer was last started/paused
  endsAt: number | null; // when the phase ends (only while running)
  taskId: string | null; // the task you're focusing on, if any
  completedFocusCount: number; // finished focus sessions in this cycle
};

/** One finished (or stopped-early) focus session, saved to the log. */
export type FocusSession = {
  id: string;
  dateKey: string; // "YYYY-MM-DD", the day it happened
  endedAt: string; // full timestamp
  minutes: number;
  taskId: string | null;
  taskTitle: string; // copied in, so the log still reads well if the task is deleted later
  subject: string;
};

const MINUTE_MS = 60_000;

export const phaseLabels: Record<Phase, string> = {
  focus: "Focus",
  shortBreak: "Short break",
  longBreak: "Long break",
};

export function phaseDurationMs(phase: Phase, settings: TimerSettings): number {
  const minutes =
    phase === "focus"
      ? settings.focusMinutes
      : phase === "shortBreak"
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes;
  return minutes * MINUTE_MS;
}

export function createTimer(settings: TimerSettings): TimerState {
  const durationMs = phaseDurationMs("focus", settings);
  return {
    phase: "focus",
    status: "idle",
    durationMs,
    remainingMs: durationMs,
    endsAt: null,
    taskId: null,
    completedFocusCount: 0,
  };
}

export function getRemainingMs(timer: TimerState, now: number): number {
  if (timer.status !== "running" || timer.endsAt === null) return timer.remainingMs;
  // Math.min: time left can only go down while running (guards against a stale "now")
  return Math.max(0, Math.min(timer.remainingMs, timer.endsAt - now));
}

export function startTimer(timer: TimerState, now: number): TimerState {
  return { ...timer, status: "running", endsAt: now + timer.remainingMs };
}

export function pauseTimer(timer: TimerState, now: number): TimerState {
  return { ...timer, status: "paused", remainingMs: getRemainingMs(timer, now), endsAt: null };
}

/**
 * Switch to a phase at its full length.
 * startAt = null → wait for the user to press Start (idle).
 * startAt = a time → already counting down from that moment (running).
 */
export function switchPhase(
  timer: TimerState,
  phase: Phase,
  settings: TimerSettings,
  startAt: number | null,
): TimerState {
  const durationMs = phaseDurationMs(phase, settings);
  return {
    ...timer,
    phase,
    durationMs,
    remainingMs: durationMs,
    status: startAt === null ? "idle" : "running",
    endsAt: startAt === null ? null : startAt + durationMs,
  };
}

/** After a focus session → short or long break. After a break → focus. */
export function nextPhase(timer: TimerState, settings: TimerSettings): { phase: Phase; completedFocusCount: number } {
  if (timer.phase !== "focus") {
    return { phase: "focus", completedFocusCount: timer.completedFocusCount };
  }
  const count = timer.completedFocusCount + 1;
  // % is "remainder": with 4 sessions per cycle, counts 4, 8, 12… get a long break
  const isLongBreak = count % settings.sessionsBeforeLongBreak === 0;
  return { phase: isLongBreak ? "longBreak" : "shortBreak", completedFocusCount: count };
}

/** Whole minutes focused so far in the current phase (0 for breaks). */
export function focusedMinutes(timer: TimerState, now: number): number {
  if (timer.phase !== "focus") return 0;
  return Math.round((timer.durationMs - getRemainingMs(timer, now)) / MINUTE_MS);
}

/** 1_125_000 ms → "18:45" */
export function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000); // round up so it shows 00:01, not 00:00, in the last second
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** 95 → "1h 35m", 40 → "40m" */
export function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}
