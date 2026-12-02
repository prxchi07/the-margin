"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fieldOrder, fieldProfiles, type FieldId } from "@/config/fields";
import type { Goal, Profile, ThemeChoice } from "@/lib/profile";
import { goalLabels, parseAttendanceRule } from "@/lib/profile";
import BranchPicker from "./BranchPicker";
import { startTour } from "@/lib/tourStart";
import ThemePicker from "./ThemePicker";

type SettingsFormProps = {
  profile: Profile;
  onUpdate: (changes: Partial<Profile>) => void; // saves only the fields passed in
};

const inputClasses =
  "w-full rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent";

export default function SettingsForm({ profile, onUpdate }: SettingsFormProps) {
  const { user, signOutUser } = useAuth();
  // Edits happen on a draft; "Save changes" writes it to Firestore
  const [draft, setDraft] = useState<Profile>(profile);
  const [attendanceText, setAttendanceText] = useState(String(profile.attendanceRule));
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function update(changes: Partial<Profile>) {
    setDraft({ ...draft, ...changes });
    setMessage(null);
  }

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const rule = parseAttendanceRule(attendanceText);
    if (rule === null) {
      setMessage({ kind: "error", text: "Minimum attendance must be a number between 1 and 100." });
      return;
    }
    const saved = { ...draft, name: draft.name.trim(), university: draft.university.trim(), attendanceRule: rule };
    // Only the fields this form edits (not the theme, which saves by itself)
    onUpdate({
      name: saved.name,
      university: saved.university,
      course: saved.course,
      year: saved.year,
      field: saved.field,
      branch: saved.branch ?? "",
      goal: saved.goal,
      attendanceRule: saved.attendanceRule,
    });
    setDraft(saved);
    setMessage({ kind: "ok", text: "Saved" });
  }

  // The theme applies straight away (no Save needed), so you can see it
  function pickTheme(theme: ThemeChoice) {
    update({ theme });
    onUpdate({ theme }); // only the theme field, so it can't undo other changes
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSave} className="rounded-card border border-border bg-surface p-5">
        <h2 className="kicker mb-3 border-b border-ink pb-1">Profile</h2>
        <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-text-muted">
            Name
            <input value={draft.name} onChange={(e) => update({ name: e.target.value })} className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            University
            <input value={draft.university} onChange={(e) => update({ university: e.target.value })} className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Course
            <input value={draft.course} onChange={(e) => update({ course: e.target.value })} placeholder="B.Tech CSE (AIML)" className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Year
            <input value={draft.year} onChange={(e) => update({ year: e.target.value })} placeholder="2nd year" className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Field
            <select value={draft.field} onChange={(e) => update({ field: e.target.value as FieldId, branch: "" })} className={inputClasses}>
              {fieldOrder.map((id) => (
                <option key={id} value={id}>
                  {fieldProfiles[id].label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Main goal
            <select value={draft.goal} onChange={(e) => update({ goal: e.target.value as Goal })} className={inputClasses}>
              {(Object.keys(goalLabels) as Goal[]).map((goal) => (
                <option key={goal} value={goal}>
                  {goalLabels[goal]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Minimum attendance (%)
            <input
              value={attendanceText}
              onChange={(e) => {
                setAttendanceText(e.target.value);
                setMessage(null);
              }}
              inputMode="decimal"
              className={`${inputClasses} w-28`}
            />
          </label>
        </div>
        <div className="mt-4 text-sm">
          <p className="mb-1 text-text-muted">Branch</p>
          <BranchPicker field={draft.field} branch={draft.branch ?? ""} course={draft.course} onPick={(field, branch) => update({ field, branch })} />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button type="submit" className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90">
            Save changes
          </button>
          {message && <p className={`text-sm ${message.kind === "ok" ? "text-success" : "text-danger"}`}>{message.text}</p>}
        </div>
      </form>

      <section className="rounded-card border border-border bg-surface p-5">
        <h2 className="kicker mb-3 border-b border-ink pb-1">Theme</h2>
        <ThemePicker value={draft.theme} onPick={pickTheme} />
      </section>

      <section className="rounded-card border border-border bg-surface p-5 text-sm">
        <h2 className="kicker mb-3 border-b border-ink pb-1">Account</h2>
        <p className="text-text-muted">Signed in as {user?.email ?? user?.displayName ?? "a test user"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={signOutUser} className="rounded-control border border-border px-3 py-1.5 hover:bg-surface-muted">
            Sign out
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ onboardingDone: false })}
            className="rounded-control px-3 py-1.5 text-text-muted hover:text-text"
          >
            Run setup again
          </button>
          <button type="button" onClick={startTour} className="rounded-control px-3 py-1.5 text-text-muted hover:text-text">
            Take the tour
          </button>
        </div>
      </section>
    </div>
  );
}
