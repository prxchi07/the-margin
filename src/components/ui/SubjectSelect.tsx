"use client";

import { sortSubjects } from "@/lib/subjects";
import type { Subject } from "@/lib/subjects";
import { inputClasses } from "./styles";

type SubjectSelectProps = {
  subjects: Subject[];
  value: string | null; // a subject id, or null for "no subject"
  onChange: (subjectId: string | null) => void;
  label?: string;
};

// A dropdown of your subjects, used by every building block.
export default function SubjectSelect({ subjects, value, onChange, label = "Subject" }: SubjectSelectProps) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)}
      aria-label={label}
      className={inputClasses}
    >
      <option value="">No subject</option>
      {sortSubjects(subjects).map((subject) => (
        <option key={subject.id} value={subject.id}>
          {subject.name}
        </option>
      ))}
    </select>
  );
}

/** The subject's name for display, or "" if none / deleted. */
export function subjectName(subjects: Subject[], subjectId: string | null): string {
  if (subjectId === null) return "";
  return subjects.find((subject) => subject.id === subjectId)?.name ?? "";
}
