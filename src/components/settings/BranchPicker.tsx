"use client";

import { branchesFor, suggestBranch } from "@/config/branches";
import { fieldProfiles, type FieldId } from "@/config/fields";

type BranchPickerProps = {
  field: FieldId;
  branch: string;
  course: string; // used to suggest a branch, e.g. "B.Tech CSE (AIML)"
  onPick: (field: FieldId, branch: string) => void; // a suggestion may change the field too
};

/** The specialisations of a field, with a suggestion read from your course name. */
export default function BranchPicker({ field, branch, course, onPick }: BranchPickerProps) {
  const suggestion = suggestBranch(course);
  const options = [{ id: "", label: "General" }, ...branchesFor(field)];
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Branch">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={branch === option.id}
            onClick={() => onPick(field, option.id)}
            className={`rounded-full border px-3 py-1 text-sm ${branch === option.id ? "border-accent bg-accent-soft text-accent" : "border-border text-text-muted hover:text-text"}`}
          >
            {option.label}
          </button>
        ))}
      </div>
      {suggestion && suggestion.id !== branch && (
        <button type="button" onClick={() => onPick(suggestion.field, suggestion.id)} className="mt-2 font-hand text-xl text-accent hover:underline">
          your course sounds like {suggestion.label}
          {suggestion.field !== field && ` (${fieldProfiles[suggestion.field].label})`} — use it?
        </button>
      )}
    </div>
  );
}
