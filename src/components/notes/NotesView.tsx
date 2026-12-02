"use client";

import EmptyState from "@/components/ui/EmptyState";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useNotes, useSubjects } from "@/hooks/useStudyData";
import { useLook } from "@/hooks/useLook";
import { getTemplate, noteTemplates } from "@/config/noteTemplates";
import type { Note } from "@/lib/blocks";
import { noteText } from "@/lib/blocks";
import SubjectSelect, { subjectName } from "@/components/ui/SubjectSelect";
import { cardClasses, inputClasses, primaryButton } from "@/components/ui/styles";
import NoteEditor from "./NoteEditor";
import { deleteAllAttachments } from "@/lib/noteAttachments";
import { Paperclip } from "lucide-react";

/*
  Notes: a list on one side, the open note on the other (stacked on phones).
  Templates come from the field profile first, then all the others.
*/
export default function NotesView() {
  const { notes, loading, addNote, updateNote, deleteNote } = useNotes();
  const { subjects } = useSubjects();
  const { field } = useLook();

  // Your field's templates first, then the rest (a Set removes duplicates)
  const templateOrder = [...new Set([...field.noteTemplates, ...noteTemplates.map((t) => t.id)])];

  const [openId, setOpenId] = useState<string | null>(useSearchParams().get("open")); // /notes?open=<id> opens that note
  const [newTemplate, setNewTemplate] = useState<string>("");
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);

  if (loading) return <p className="text-sm text-text-muted">Loading notes…</p>;

  function createNote() {
    const template = getTemplate(newTemplate || templateOrder[0]);
    const now = new Date().toISOString(); // fine: runs in a click handler, not during render
    const note: Note = {
      id: crypto.randomUUID(),
      template: template.id,
      title: "",
      subjectId: subjectFilter,
      sections: Object.fromEntries(template.sections.map((section) => [section.key, ""])),
      createdAt: now,
      updatedAt: now,
    };
    addNote(note);
    setOpenId(note.id);
  }

  const query = search.trim().toLowerCase();
  const shown = notes
    .filter((note) => subjectFilter === null || note.subjectId === subjectFilter)
    .filter((note) => query === "" || noteText(note).toLowerCase().includes(query))
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)); // newest first
  const openNote = notes.find((note) => note.id === openId) ?? null;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_3fr]">
      <div className="flex flex-col gap-3">
        <div className={cardClasses}>
          <p className="kicker mb-3 border-b border-ink pb-1">New note</p>
          <div className="flex gap-2">
            <select value={newTemplate || templateOrder[0]} onChange={(e) => setNewTemplate(e.target.value)} aria-label="Template" className={inputClasses}>
              {templateOrder.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
            <button type="button" onClick={createNote} className={`${primaryButton} shrink-0`}>
              Create
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes" aria-label="Search notes" className={inputClasses} />
          <SubjectSelect subjects={subjects} value={subjectFilter} onChange={setSubjectFilter} label="Filter by subject" />
        </div>

        {shown.length === 0 ? (
          <div className="rounded-card border border-border bg-surface">
            <EmptyState first={notes.length === 0}>{notes.length === 0 ? "Pick a template above and create your first note." : "No notes match."}</EmptyState>
          </div>
        ) : (
          <ul className="rounded-card border border-border bg-surface">
            {shown.map((note) => (
              <li key={note.id} className="border-b border-border last:border-b-0">
                <button
                  type="button"
                  onClick={() => setOpenId(note.id)}
                  className={`w-full px-4 py-3 text-left text-sm hover:bg-surface-muted ${note.id === openId ? "bg-accent-soft" : ""}`}
                >
                  <span className="block truncate font-medium">
                    {note.title || "Untitled"}
                    {(note.attachments?.length ?? 0) > 0 && <Paperclip size={13} aria-label="has attached files" className="ml-1 inline text-text-muted" />}
                  </span>
                  <span className="block truncate text-xs text-text-muted">
                    {[note.template, subjectName(subjects, note.subjectId), note.updatedAt.slice(0, 10)].filter(Boolean).join(" · ")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        {openNote ? (
          // key = note id: switching notes gives the editor a fresh draft
          <NoteEditor
            key={openNote.id}
            note={openNote}
            subjects={subjects}
            onSave={(changes) => updateNote(openNote.id, { ...changes, updatedAt: new Date().toISOString() })}
            onDelete={() => {
              // Delete the attached files from Storage first, then the note
              void deleteAllAttachments(openNote.attachments ?? []).then(() => deleteNote(openNote.id));
              setOpenId(null);
            }}
            onClose={() => setOpenId(null)}
          />
        ) : (
          <p className="hidden rounded-card border border-dashed border-border p-8 text-center text-sm text-text-muted lg:block">
            Open a note on the left, or create a new one.
          </p>
        )}
      </div>
    </div>
  );
}
