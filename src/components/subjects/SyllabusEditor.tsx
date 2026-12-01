"use client";

import { useState } from "react";
import { useChainedEdits } from "@/hooks/useChainedEdits";
import type { Syllabus } from "@/lib/syllabus";
import { addTopic, addUnit, allTopics, progress, removeTopic, removeUnit, toggleTopic } from "@/lib/syllabus";

type SyllabusEditorProps = {
  syllabus: Syllabus;
  onChange: (syllabus: Syllabus) => void;
};

const inputClasses =
  "min-w-0 flex-1 rounded-control border border-border bg-surface px-3 py-1.5 text-sm outline-none focus:border-accent";

export default function SyllabusEditor({ syllabus, onChange }: SyllabusEditorProps) {
  // Quick edits build on each other instead of on a value that might be out of date
  const chain = useChainedEdits(syllabus);
  function apply(change: (current: Syllabus) => Syllabus) {
    onChange(chain(change));
  }

  const [newUnit, setNewUnit] = useState("");
  // One "new topic" text box per unit, keyed by unit id
  const [newTopics, setNewTopics] = useState<Record<string, string>>({});

  function handleAddUnit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newUnit.trim() === "") return;
    apply((current) => addUnit(current, newUnit));
    setNewUnit("");
  }

  function handleAddTopic(event: React.FormEvent<HTMLFormElement>, unitId: string) {
    event.preventDefault();
    const title = newTopics[unitId] ?? "";
    if (title.trim() === "") return;
    apply((current) => addTopic(current, unitId, title));
    setNewTopics({ ...newTopics, [unitId]: "" }); // [unitId]: computed key, like map.put(unitId, "") in Java
  }

  const overall = allTopics(syllabus);

  return (
    <div>
      {overall.length > 0 && (
        <p className="mb-3 text-sm text-text-muted">
          {overall.filter((t) => t.done).length} of {overall.length} topics covered ({Math.round(progress(overall) * 100)}%)
        </p>
      )}

      <div className="flex flex-col gap-3">
        {syllabus.units.map((unit) => {
          const unitProgress = progress(unit.topics);
          return (
            <section key={unit.id} className="rounded-card border border-border bg-surface p-4">
              <div className="flex items-center gap-3">
                <h3 className="min-w-0 flex-1 text-sm font-medium">{unit.title}</h3>
                <div className="h-1.5 w-24 rounded-full bg-surface-muted" aria-hidden="true">
                  <div className={`h-full rounded-full ${unitProgress === 1 ? "bg-success" : "bg-accent"}`} style={{ width: `${unitProgress * 100}%` }} />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete "${unit.title}" and its topics?`)) apply((current) => removeUnit(current, unit.id));
                  }}
                  className="text-xs text-text-muted hover:text-danger"
                >
                  Delete
                </button>
              </div>

              <ul className="mt-2">
                {unit.topics.map((topic) => (
                  <li key={topic.id} className="flex items-center gap-2 py-1 text-sm">
                    <input
                      type="checkbox"
                      checked={topic.done}
                      onChange={() => apply((current) => toggleTopic(current, unit.id, topic.id))}
                      aria-label={`Mark "${topic.title}" as covered`}
                      className="h-4 w-4 accent-accent"
                    />
                    <span className={`flex-1 ${topic.done ? "text-text-muted line-through" : ""}`}>{topic.title}</span>
                    <button
                      type="button"
                      onClick={() => apply((current) => removeTopic(current, unit.id, topic.id))}
                      aria-label={`Remove topic "${topic.title}"`}
                      className="text-xs text-text-muted hover:text-danger"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>

              <form onSubmit={(event) => handleAddTopic(event, unit.id)} className="mt-2 flex gap-2">
                <input
                  value={newTopics[unit.id] ?? ""}
                  onChange={(e) => setNewTopics({ ...newTopics, [unit.id]: e.target.value })}
                  placeholder="Add a topic, e.g. 3NF and BCNF"
                  aria-label={`New topic in ${unit.title}`}
                  className={inputClasses}
                />
                <button type="submit" className="text-sm text-accent">
                  Add
                </button>
              </form>
            </section>
          );
        })}
      </div>

      <form onSubmit={handleAddUnit} className="mt-3 flex gap-2">
        <input
          value={newUnit}
          onChange={(e) => setNewUnit(e.target.value)}
          placeholder="Add a unit, e.g. Unit 3 · Normalization"
          aria-label="New unit"
          className={inputClasses}
        />
        <button type="submit" className="rounded-control bg-accent px-4 py-1.5 text-sm font-medium text-on-accent hover:opacity-90">
          Add unit
        </button>
      </form>
      <p className="mt-2 text-xs text-text-muted">Coming in Phase 5: upload the syllabus PDF and the AI fills this in.</p>
    </div>
  );
}
