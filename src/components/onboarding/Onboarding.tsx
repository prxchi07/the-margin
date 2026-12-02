"use client";

import { useState } from "react";
import { fieldOrder, fieldProfiles } from "@/config/fields";
import type { Goal, Profile } from "@/lib/profile";
import { goalLabels, knownUniversities, parseAttendanceRule } from "@/lib/profile";
import BranchPicker from "@/components/settings/BranchPicker";
import { findBranch } from "@/config/branches";
import ThemePicker from "@/components/settings/ThemePicker";

type OnboardingProps = {
  initial: Profile; // defaults, with the name pre-filled from the Google account
  onFinish: (profile: Profile) => void;
};

const STEP_TITLES = ["About you", "What are you studying?", "Your course", "What's your main goal?", "Pick a look"];
const OTHER_UNIVERSITY = "__other__"; // special value for the "Other" option in the dropdown

const inputClasses =
  "w-full rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent";

const optionClasses = (selected: boolean) =>
  `rounded-control border p-3 text-left text-sm ${
    selected ? "border-2 border-accent bg-accent-soft" : "border-border hover:bg-surface-muted"
  }`;

export default function Onboarding({ initial, onFinish }: OnboardingProps) {
  const [step, setStep] = useState(0);
  // Everything typed so far. Nothing is saved until "Finish".
  const [draft, setDraft] = useState<Profile>(initial);
  const [universityChoice, setUniversityChoice] = useState(
    knownUniversities.some((u) => u.name === initial.university) ? initial.university : OTHER_UNIVERSITY,
  );
  const [attendanceText, setAttendanceText] = useState(String(initial.attendanceRule));
  const [error, setError] = useState("");

  const isLastStep = step === STEP_TITLES.length - 1;

  // Partial<Profile> = "some of Profile's fields" (like an object with only the fields you pass)
  function update(changes: Partial<Profile>) {
    setDraft({ ...draft, ...changes });
    setError("");
  }

  function pickUniversity(choice: string) {
    setUniversityChoice(choice);
    const known = knownUniversities.find((u) => u.name === choice);
    if (known) {
      // A known university fills in its attendance rule (still editable)
      update({ university: known.name, attendanceRule: known.attendanceRule });
      setAttendanceText(String(known.attendanceRule));
    } else {
      update({ university: "" });
    }
  }

  /** Check the current step; returns the profile to use, or null if something's wrong. */
  function validatedDraft(): Profile | null {
    if (step === 0) {
      const rule = parseAttendanceRule(attendanceText);
      if (rule === null) {
        setError("Enter a minimum attendance between 1 and 100, e.g. 75.");
        return null;
      }
      return { ...draft, name: draft.name.trim(), university: draft.university.trim(), attendanceRule: rule };
    }
    return draft;
  }

  function goNext(skip: boolean) {
    // Skipping keeps the defaults for this step, so no validation needed
    const next = skip ? draft : validatedDraft();
    if (next === null) return;
    setDraft(next);
    setError("");
    if (isLastStep) onFinish({ ...next, onboardingDone: true, tourDone: next.tourDone ?? false });
    else setStep(step + 1);
  }

  return (
    <div data-no-reload className="mx-auto mt-10 max-w-lg">
      {/* Progress bar: one segment per step */}
      <div className="mb-4 flex gap-1.5" aria-hidden="true">
        {STEP_TITLES.map((title, index) => (
          <span key={title} className={`h-1 flex-1 rounded-full ${index <= step ? "bg-accent" : "bg-surface-muted"}`} />
        ))}
      </div>
      <p className="text-xs text-text-muted">
        Step {step + 1} of {STEP_TITLES.length}
      </p>
      <h1 className="mb-5 mt-1 border-b-2 border-ink pb-2 font-display text-4xl leading-tight">{STEP_TITLES[step]}</h1>

      <div className="rounded-card border border-border bg-surface p-5">
        {step === 0 && (
          <div className="flex flex-col gap-4 text-sm">
            <label className="flex flex-col gap-1 text-text-muted">
              Your name
              <input value={draft.name} onChange={(e) => update({ name: e.target.value })} className={inputClasses} />
            </label>
            <label className="flex flex-col gap-1 text-text-muted">
              University
              <select value={universityChoice} onChange={(e) => pickUniversity(e.target.value)} className={inputClasses}>
                {knownUniversities.map((u) => (
                  <option key={u.name} value={u.name}>
                    {u.name}
                  </option>
                ))}
                <option value={OTHER_UNIVERSITY}>Other</option>
              </select>
            </label>
            {universityChoice === OTHER_UNIVERSITY && (
              <input
                value={draft.university}
                onChange={(e) => update({ university: e.target.value })}
                placeholder="Your university's name"
                aria-label="University name"
                className={inputClasses}
              />
            )}
            <label className="flex flex-col gap-1 text-text-muted">
              Minimum attendance (%)
              <input
                value={attendanceText}
                onChange={(e) => {
                  setAttendanceText(e.target.value);
                  setError("");
                }}
                inputMode="decimal"
                className={`${inputClasses} w-28`}
              />
              <span className="text-xs">Used by the attendance tracker. You can set a different number per subject later.</span>
            </label>
          </div>
        )}

        {step === 1 && (
          <>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {fieldOrder.map((id) => (
                <button key={id} type="button" onClick={() => update({ field: id, branch: "" })} className={optionClasses(draft.field === id)}>
                  {fieldProfiles[id].label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-text-muted">You&apos;ll get: {fieldProfiles[draft.field].youGet}</p>
            <div className="mt-4">
              <p className="kicker mb-2">Your branch</p>
              <BranchPicker field={draft.field} branch={draft.branch ?? ""} course={draft.course} onPick={(field, branch) => update({ field, branch })} />
            </div>
          </>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4 text-sm">
            <label className="flex flex-col gap-1 text-text-muted">
              Course
              <input value={draft.course} onChange={(e) => update({ course: e.target.value })} placeholder="B.Tech CSE (AIML)" className={inputClasses} />
            </label>
            {/* Suggests a branch from what you type (you decide) */}
            <div>
              <p className="mb-1 text-text-muted">
                {fieldProfiles[draft.field].label} · {findBranch(draft.field, draft.branch)?.label ?? "General"}
              </p>
              <BranchPicker field={draft.field} branch={draft.branch ?? ""} course={draft.course} onPick={(field, branch) => update({ field, branch })} />
            </div>
            <label className="flex flex-col gap-1 text-text-muted">
              Year
              <input value={draft.year} onChange={(e) => update({ year: e.target.value })} placeholder="2nd year" className={inputClasses} />
            </label>
            <p className="text-xs text-text-muted">
              After setup, add your subjects on the Subjects page and your weekly timetable on the Attendance page.
            </p>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-2">
            {(Object.keys(goalLabels) as Goal[]).map((goal) => (
              <button key={goal} type="button" onClick={() => update({ goal })} className={optionClasses(draft.goal === goal)}>
                {goalLabels[goal]}
              </button>
            ))}
          </div>
        )}

        {step === 4 && (
          <>
            <ThemePicker value={draft.theme} onPick={(theme) => update({ theme })} />
            <p className="mt-3 text-sm text-text-muted">Your field adds its own touches on top (3D scene, textures, widgets). Change both any time in Settings.</p>
          </>
        )}

        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      </div>

      <div className="mt-4 flex items-center justify-between">
        {step > 0 ? (
          <button type="button" onClick={() => setStep(step - 1)} className="text-sm text-text-muted hover:text-text">
            ← Back
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button type="button" onClick={() => goNext(true)} className="rounded-control px-3 py-2 text-sm text-text-muted hover:text-text">
            Skip
          </button>
          <button
            type="button"
            onClick={() => goNext(false)}
            className="rounded-control bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:opacity-90"
          >
            {isLastStep ? "Finish" : "Continue"}
          </button>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-text-muted">You can change all of this later in Settings.</p>
    </div>
  );
}
