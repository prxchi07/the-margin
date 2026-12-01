"use client";

import { useState } from "react";
import type { TimerSettings } from "@/lib/timer";

type TimerSettingsPanelProps = {
  settings: TimerSettings;
  onChange: (settings: TimerSettings) => void;
};

const presets = [
  { label: "25 / 5", focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15 },
  { label: "50 / 10", focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 20 },
];

const inputClasses =
  "w-20 rounded-control border border-border bg-surface px-2 py-1 text-sm outline-none focus:border-accent";

export default function TimerSettingsPanel({ settings, onChange }: TimerSettingsPanelProps) {
  const matchingPreset = presets.find(
    (preset) =>
      preset.focusMinutes === settings.focusMinutes &&
      preset.shortBreakMinutes === settings.shortBreakMinutes &&
      preset.longBreakMinutes === settings.longBreakMinutes,
  );

  const [showCustom, setShowCustom] = useState(false);
  // The custom fields edit a "draft" copy (as text), saved only when valid
  const [draft, setDraft] = useState({
    focus: String(settings.focusMinutes),
    shortBreak: String(settings.shortBreakMinutes),
    longBreak: String(settings.longBreakMinutes),
  });
  const [error, setError] = useState("");

  function toggleCustom() {
    if (!showCustom) {
      // Opening: start the fields from the current settings (a preset may have changed them)
      setDraft({
        focus: String(settings.focusMinutes),
        shortBreak: String(settings.shortBreakMinutes),
        longBreak: String(settings.longBreakMinutes),
      });
      setError("");
    }
    setShowCustom(!showCustom);
  }

  function saveCustom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const focus = Number(draft.focus);
    const shortBreak = Number(draft.shortBreak);
    const longBreak = Number(draft.longBreak);

    // Number.isInteger also rejects empty text, letters and decimals
    const valid =
      Number.isInteger(focus) && focus >= 1 && focus <= 180 &&
      Number.isInteger(shortBreak) && shortBreak >= 1 && shortBreak <= 60 &&
      Number.isInteger(longBreak) && longBreak >= 1 && longBreak <= 60;

    if (!valid) {
      setError("Use whole minutes: focus 1–180, breaks 1–60.");
      return;
    }
    setError("");
    onChange({ ...settings, focusMinutes: focus, shortBreakMinutes: shortBreak, longBreakMinutes: longBreak });
    setShowCustom(false);
  }

  const chipClasses = (selected: boolean) =>
    `rounded-control border px-3 py-1 text-sm ${
      selected ? "border-accent bg-accent-soft text-accent" : "border-border text-text-muted hover:text-text"
    }`;

  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <p className="kicker mb-3 border-b border-ink pb-1">Session length</p>
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            // Copy only the three lengths: spreading the whole preset would also save its "label"
            onClick={() =>
              onChange({
                ...settings,
                focusMinutes: preset.focusMinutes,
                shortBreakMinutes: preset.shortBreakMinutes,
                longBreakMinutes: preset.longBreakMinutes,
              })
            }
            className={chipClasses(matchingPreset?.label === preset.label)}
          >
            {preset.label}
          </button>
        ))}
        <button type="button" onClick={toggleCustom} className={chipClasses(!matchingPreset)}>
          {matchingPreset ? "Custom" : `Custom: ${settings.focusMinutes} / ${settings.shortBreakMinutes}`}
        </button>

        <label className="ml-auto flex items-center gap-2 text-sm text-text-muted">
          <input
            type="checkbox"
            checked={settings.chime}
            onChange={() => onChange({ ...settings, chime: !settings.chime })}
            className="h-4 w-4 accent-accent"
          />
          Chime when done
        </label>
      </div>

      {showCustom && (
        <form onSubmit={saveCustom} className="mt-3 flex flex-wrap items-end gap-3 text-sm">
          <label className="flex flex-col gap-1 text-text-muted">
            Focus (min)
            <input value={draft.focus} onChange={(e) => setDraft({ ...draft, focus: e.target.value })} inputMode="numeric" className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Short break
            <input value={draft.shortBreak} onChange={(e) => setDraft({ ...draft, shortBreak: e.target.value })} inputMode="numeric" className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Long break
            <input value={draft.longBreak} onChange={(e) => setDraft({ ...draft, longBreak: e.target.value })} inputMode="numeric" className={inputClasses} />
          </label>
          <button type="submit" className="rounded-control bg-accent px-3 py-1.5 font-medium text-on-accent hover:opacity-90">
            Save
          </button>
          {error && <p className="w-full text-danger">{error}</p>}
        </form>
      )}
      <p className="mt-2 text-xs text-text-muted">
        A long break comes after every {settings.sessionsBeforeLongBreak} focus sessions.
      </p>
    </div>
  );
}
