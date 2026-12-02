"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useToday } from "@/hooks/useToday";
import { useFocusSessions, useProfile, useTasks, useTimerSettings } from "@/hooks/useStudyData";
import type { FocusSession, Phase, TimerSettings, TimerState } from "@/lib/timer";
import {
  DEFAULT_TIMER_SETTINGS,
  createTimer,
  focusedMinutes,
  formatClock,
  getRemainingMs,
  nextPhase,
  pauseTimer,
  phaseLabels,
  startTimer,
  switchPhase,
} from "@/lib/timer";
import { playChime } from "@/lib/sound";
import TimerVisual from "./TimerVisual";
import { themeFor } from "@/config/themes";
import { skinFor } from "@/config/fieldSkins";
import TimerSettingsPanel from "./TimerSettingsPanel";
import TodaySessions from "./TodaySessions";

// Constant fallback for the device-only timer state (see the note in useLocalStorage)
const INITIAL_TIMER: TimerState = createTimer(DEFAULT_TIMER_SETTINGS);
const PHASES: Phase[] = ["focus", "shortBreak", "longBreak"];

export default function FocusTimer() {
  // Settings, sessions and tasks live in Firestore (synced across devices).
  // The RUNNING timer stays on this device: a countdown belongs to the
  // laptop or phone it's running on.
  const { settings, saveSettings } = useTimerSettings();
  const [timer, setTimer] = useLocalStorage<TimerState>("studyhub.timer", INITIAL_TIMER);
  const { sessions, addSession } = useFocusSessions();
  const { tasks } = useTasks();
  const today = useToday();
  const { profile } = useProfile();
  // The timer picture and Start words come from your field skin, unless the theme overrides them
  const theme = themeFor(profile.theme);
  const skin = skinFor(profile.field);
  const timerVisual = theme.timer ?? skin.timer;
  const startLabel = theme.startLabel ?? skin.words.focus;

  // "now" only exists to make the clock re-render while running. It's null
  // until the first tick, because reading the time during render isn't allowed.
  const [now, setNow] = useState<number | null>(null);

  const remainingMs = now === null ? timer.remainingMs : getRemainingMs(timer, now);
  const isBreak = timer.phase !== "focus";
  const clock = formatClock(remainingMs);
  const openTasks = tasks.filter((task) => !task.done);
  const selectedTask = tasks.find((task) => task.id === timer.taskId) ?? null;

  /** Save a focus session to the log (ignored if shorter than a minute). */
  function logFocus(minutes: number, endedAt: number) {
    if (minutes < 1 || today === null) return;
    const session: FocusSession = {
      id: crypto.randomUUID(),
      dateKey: today,
      endedAt: new Date(endedAt).toISOString(),
      minutes,
      taskId: selectedTask?.id ?? null, // ?. means "if selectedTask is null, give undefined instead of crashing"
      taskTitle: selectedTask?.title ?? "",
      subject: selectedTask?.subject ?? "",
    };
    addSession(session);
  }

  /** Move on from the current phase: log focus time, then go to the next phase. */
  function advance(at: number, { logMinutes, autoStart }: { logMinutes: number; autoStart: boolean }) {
    logFocus(logMinutes, at);
    const next = nextPhase(timer, settings);
    setTimer({
      ...switchPhase(timer, next.phase, settings, autoStart ? at : null),
      completedFocusCount: next.completedFocusCount,
    });
  }

  // Called by the interval below. useEffectEvent lets it always see the
  // LATEST timer/settings without restarting the interval on every render.
  const onTick = useEffectEvent(() => {
    const current = Date.now();
    setNow(current);
    if (timer.status === "running" && timer.endsAt !== null && current >= timer.endsAt) {
      if (settings.chime) playChime();
      if (isBreak) {
        // Break over: get ready for the next focus session, but wait for you to press Start
        advance(current, { logMinutes: 0, autoStart: false });
      } else {
        // Focus done: log the full session and start the break by itself
        advance(current, { logMinutes: Math.round(timer.durationMs / 60_000), autoStart: true });
      }
    }
  });

  // While running, tick 4 times a second (smooth clock, and a missed tick never matters
  // because the time left is always computed from endsAt).
  useEffect(() => {
    if (timer.status !== "running") return;
    const id = window.setInterval(onTick, 250);
    return () => window.clearInterval(id); // stop ticking when paused or when leaving the page
  }, [timer.status]);

  // Show the countdown in the browser tab title, so you can see it from other tabs.
  useEffect(() => {
    if (timer.status === "idle") return;
    document.title = `${clock} · ${phaseLabels[timer.phase]}`;
    return () => {
      document.title = "The Margin";
    };
  }, [clock, timer.status, timer.phase]);

  // ----- button handlers (reading the time inside a click handler is fine) -----

  function handleStartPause() {
    const current = Date.now();
    setNow(current);
    setTimer(timer.status === "running" ? pauseTimer(timer, current) : startTimer(timer, current));
  }

  function handleSkip() {
    const current = Date.now();
    // Skipping focus early still logs the minutes you did; skipping a break logs nothing.
    advance(current, { logMinutes: focusedMinutes(timer, current), autoStart: false });
  }

  function handleReset() {
    setTimer(switchPhase(timer, timer.phase, settings, null));
  }

  function handlePhaseTab(phase: Phase) {
    setTimer(switchPhase(timer, phase, settings, null));
  }

  function handleSettingsChange(newSettings: TimerSettings) {
    saveSettings(newSettings);
    // Apply new lengths straight away if nothing is in progress
    if (timer.status === "idle") {
      setTimer(switchPhase(timer, timer.phase, newSettings, null));
    }
  }

  if (today === null) {
    return <p className="text-sm text-text-muted">Loading the timer…</p>;
  }

  const todaysSessions = sessions.filter((session) => session.dateKey === today);
  const sessionNumber = (timer.completedFocusCount % settings.sessionsBeforeLongBreak) + 1;
  const progress = timer.durationMs === 0 ? 0 : 1 - remainingMs / timer.durationMs;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-card border border-border bg-surface p-6 text-center">
        {/* Phase tabs */}
        <div className="mb-6 flex justify-center gap-2" role="tablist" aria-label="Timer phase">
          {PHASES.map((phase) => (
            <button
              key={phase}
              type="button"
              role="tab"
              aria-selected={timer.phase === phase}
              onClick={() => handlePhaseTab(phase)}
              className={`rounded-control px-3 py-1 text-sm ${
                timer.phase === phase ? "bg-surface-muted font-medium text-text" : "text-text-muted hover:text-text"
              }`}
            >
              {phaseLabels[phase]}
            </button>
          ))}
        </div>

        <TimerVisual visual={timerVisual} progress={progress} isBreak={isBreak} level={sessionNumber}>
          <p className="font-display text-7xl tabular-nums leading-none" aria-live="off">
            {clock}
          </p>
          <p className="mt-1 text-sm text-text-muted">
            {isBreak ? "Time to rest" : `Session ${sessionNumber} of ${settings.sessionsBeforeLongBreak}`}
          </p>
        </TimerVisual>

        <div className="mt-6 flex justify-center gap-2">
          <button
            type="button"
            onClick={handleStartPause}
            className="min-w-28 rounded-control bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:opacity-90"
          >
            {timer.status === "running" ? "Pause" : timer.status === "paused" ? "Resume" : startLabel}
          </button>
          <button type="button" onClick={handleSkip} className="rounded-control border border-border px-4 py-2 text-sm hover:bg-surface-muted">
            {isBreak ? "Skip break" : "Finish early"}
          </button>
          <button type="button" onClick={handleReset} className="rounded-control px-3 py-2 text-sm text-text-muted hover:text-text">
            Reset
          </button>
        </div>

        {/* Which task this session counts towards */}
        <label className="mx-auto mt-6 flex max-w-sm flex-col gap-1 text-left text-sm text-text-muted">
          Focusing on
          <select
            value={timer.taskId ?? ""}
            onChange={(event) => setTimer({ ...timer, taskId: event.target.value || null })}
            className="rounded-control border border-border bg-surface px-3 py-2 text-text outline-none focus:border-accent"
          >
            <option value="">No specific task</option>
            {openTasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
                {task.subject ? ` (${task.subject})` : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      <TodaySessions sessions={todaysSessions} />
      <TimerSettingsPanel settings={settings} onChange={handleSettingsChange} />
    </div>
  );
}
