"use client";

import VoiceTextarea from "@/components/ui/VoiceTextarea";
import { useState } from "react";
import { getTemplate } from "@/config/noteTemplates";
import type { Note } from "@/lib/blocks";
import type { Subject } from "@/lib/subjects";
import SubjectSelect from "@/components/ui/SubjectSelect";
import NoteAttachments from "./NoteAttachments";
import { cardClasses, inputClasses, primaryButton, secondaryButton } from "@/components/ui/styles";

type NoteEditorProps = {
  note: Note;
  subjects: Subject[];
  onSave: (changes: Pick<Note, "title" | "subjectId" | "sections">) => void;
  onDelete: () => void;
  onClose: () => void;
};

/*
  Edits a DRAFT copy of the note; nothing is written until you press Save.
  (Saving on every keystroke would mean hundreds of Firestore writes.)
*/
export default function NoteEditor({ note, subjects, onSave, onDelete, onClose }: NoteEditorProps) {
  const template = getTemplate(note.template);
  const [title, setTitle] = useState(note.title);
  const [subjectId, setSubjectId] = useState(note.subjectId);
  const [sections, setSections] = useState<Record<string, string>>(note.sections);
  const [saved, setSaved] = useState(true);

  // Sections saved on the note that this template no longer has (e.g. a template was edited) are kept, not lost
  const extraKeys = Object.keys(sections).filter((key) => !template.sections.some((section) => section.key === key));

  function changeSection(key: string, text: string) {
    setSections({ ...sections, [key]: text }); // [key] = "computed key": use the variable's value as the field name
    setSaved(false);
  }

  function save() {
    onSave({ title: title.trim(), subjectId, sections });
    setSaved(true);
  }

  return (
    <div className={cardClasses} data-no-reload={saved ? undefined : ""}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs text-text-muted">{template.id}</p>
        <button type="button" onClick={onClose} className="text-xs text-text-muted hover:text-text">
          Close
        </button>
      </div>
      <input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          setSaved(false);
        }}
        placeholder="Title"
        aria-label="Note title"
        className={`${inputClasses} mb-2 text-base font-medium`}
      />
      <div className="mb-3">
        <SubjectSelect
          subjects={subjects}
          value={subjectId}
          onChange={(id) => {
            setSubjectId(id);
            setSaved(false);
          }}
        />
      </div>

      <div className="flex flex-col gap-3">
        {template.sections.map((section) => (
          <div key={section.key} className="flex flex-col gap-1 text-sm">
            <span className="font-medium">{section.label}</span>
            <VoiceTextarea
              value={sections[section.key] ?? ""}
              onText={(text) => changeSection(section.key, text)}
              placeholder={section.hint}
              aria-label={section.label}
              rows={template.sections.length === 1 ? 14 : 4}
              className={inputClasses}
            />
          </div>
        ))}
        {extraKeys.map((key) => (
          <div key={key} className="flex flex-col gap-1 text-sm">
            <span className="font-medium">{key}</span>
            <VoiceTextarea value={sections[key]} onText={(text) => changeSection(key, text)} aria-label={key} rows={3} className={inputClasses} />
          </div>
        ))}
      </div>

      {/* Attachments save on their own (they don't wait for the Save button) */}
      <NoteAttachments
        note={note}
        onUseText={(text) => {
          // Add the file's text to the end of the first box, then the user saves as usual
          const firstKey = template.sections[0].key;
          changeSection(firstKey, [sections[firstKey] ?? "", text].filter(Boolean).join("\n\n"));
        }}
      />

      <div className="mt-4 flex items-center gap-2">
        <button type="button" onClick={save} disabled={saved} className={primaryButton}>
          {saved ? "Saved" : "Save"}
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Delete this note? This can't be undone.")) onDelete();
          }}
          className={`${secondaryButton} ml-auto hover:text-danger`}
        >
          Delete
        </button>
      </div>
    </div>
  );
}
