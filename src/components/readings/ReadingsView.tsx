"use client";

import EmptyState from "@/components/ui/EmptyState";
import { useState } from "react";
import { useReadings, useSubjects } from "@/hooks/useStudyData";
import type { Reading, ReadingKind, ReadingStatus } from "@/lib/blocks";
import { readingKindLabels, readingStatusLabels, safeLink } from "@/lib/blocks";
import SubjectSelect, { subjectName } from "@/components/ui/SubjectSelect";
import { cardClasses, chipClasses, inputClasses, primaryButton } from "@/components/ui/styles";

// Typed lists of the keys, so .map() gives ReadingKind / ReadingStatus values (not plain strings)
const kinds = Object.keys(readingKindLabels) as ReadingKind[];
const statuses = Object.keys(readingStatusLabels) as ReadingStatus[];

export default function ReadingsView() {
  const { readings, loading, addReading, updateReading, deleteReading } = useReadings();
  const { allSubjects: subjects } = useSubjects(); // every semester\'s, so older things keep their subject

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [kind, setKind] = useState<ReadingKind>("book");
  const [link, setLink] = useState("");
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [filter, setFilter] = useState<ReadingStatus | "all">("all");
  const [error, setError] = useState("");

  if (loading) return <p className="text-sm text-text-muted">Loading reading list…</p>;

  function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim() === "") {
      setError("Enter a title.");
      return;
    }
    const cleanLink = safeLink(link);
    if (link.trim() !== "" && cleanLink === "") {
      setError("That link doesn't look like a web address.");
      return;
    }
    const reading: Reading = {
      id: crypto.randomUUID(),
      title: title.trim(),
      author: author.trim(),
      kind,
      status: "toRead",
      subjectId,
      link: cleanLink,
      notes: "",
      createdAt: new Date().toISOString(),
    };
    addReading(reading);
    setTitle("");
    setAuthor("");
    setLink("");
    setError("");
  }

  // "Reading" first, then "To read", then "Done"; newest first inside each
  const statusRank: Record<ReadingStatus, number> = { reading: 0, toRead: 1, done: 2 };
  const shown = readings
    .filter((reading) => filter === "all" || reading.status === filter)
    .sort((a, b) => statusRank[a.status] - statusRank[b.status] || (a.createdAt < b.createdAt ? 1 : -1));

  return (
    <>
      <form onSubmit={handleAdd} className={`${cardClasses} mb-4`}>
        <p className="kicker mb-3 border-b border-ink pb-1">Add a reading</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
          <input value={title} onChange={(e) => { setTitle(e.target.value); setError(""); }} placeholder="Title" aria-label="Title" className={`${inputClasses} sm:col-span-2`} />
          <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author / court" aria-label="Author" className={inputClasses} />
          <select value={kind} onChange={(e) => setKind(e.target.value as ReadingKind)} aria-label="Kind" className={inputClasses}>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {readingKindLabels[k]}
              </option>
            ))}
          </select>
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link (optional)" aria-label="Link" className={`${inputClasses} sm:col-span-2`} />
          <div className="sm:col-span-2">
            <SubjectSelect subjects={subjects} value={subjectId} onChange={setSubjectId} />
          </div>
        </div>
        <button type="submit" className={`${primaryButton} mt-2`}>
          Add
        </button>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </form>

      <div className="mb-3 flex flex-wrap gap-1">
        <button type="button" onClick={() => setFilter("all")} className={chipClasses(filter === "all")}>
          All {readings.length}
        </button>
        {statuses.map((status) => (
          <button key={status} type="button" onClick={() => setFilter(status)} className={chipClasses(filter === status)}>
            {readingStatusLabels[status]} {readings.filter((r) => r.status === status).length}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className={cardClasses}>
          <EmptyState first={readings.length === 0}>{readings.length === 0 ? "Add a book, article, case or paper above." : "Nothing here."}</EmptyState>
        </div>
      ) : (
        <ul className="rounded-card border border-border bg-surface">
          {shown.map((reading) => (
            <li key={reading.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-4 py-3 text-sm last:border-b-0">
              <div className="min-w-0 flex-1">
                <p className={reading.status === "done" ? "text-text-muted line-through" : "font-medium"}>
                  {reading.link ? (
                    <a href={reading.link} target="_blank" rel="noopener noreferrer" className="hover:text-accent">
                      {reading.title}
                    </a>
                  ) : (
                    reading.title
                  )}
                </p>
                <p className="text-xs text-text-muted">
                  {[readingKindLabels[reading.kind], reading.author, subjectName(subjects, reading.subjectId)].filter(Boolean).join(" · ")}
                </p>
              </div>
              <select
                value={reading.status}
                onChange={(e) => updateReading(reading.id, { status: e.target.value as ReadingStatus })}
                aria-label={`Status of "${reading.title}"`}
                className="rounded-control border border-border bg-surface px-2 py-1 text-xs"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {readingStatusLabels[status]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  deleteReading(reading.id);
                }}
                className="text-xs text-text-muted hover:text-danger"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
