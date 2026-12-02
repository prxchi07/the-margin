"use client";

import { Paperclip } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import type { Note, NoteAttachment } from "@/lib/blocks";
import { MAX_ATTACHMENTS, formatBytes } from "@/lib/blocks";
import { attachFile, attachmentUrl, clearUploadProgress, removeAttachment, useUploadProgress } from "@/lib/noteAttachments";
import { IMPORT_ACCEPT, IMPORT_MAX_BYTES, IMPORT_TYPES_TEXT, looksImportable } from "@/lib/syllabusImport";
import { secondaryButton } from "@/components/ui/styles";

type NoteAttachmentsProps = {
  note: Note;
  onUseText: (text: string) => void; // copy a file's text into the note
};

/*
  Files attached to a note (PDF, Word, photos). The original stays in Firebase
  Storage; its text is pulled out so search and the AI assistant can use it.
*/
export default function NoteAttachments({ note, onUseText }: NoteAttachmentsProps) {
  const { user } = useAuth();
  const upload = useUploadProgress(note.id);
  const files = note.attachments ?? [];

  function pick(file: File | undefined) {
    if (!file || !user) return;
    clearUploadProgress(note.id);
    if (!looksImportable(file)) return alert(`Attach ${IMPORT_TYPES_TEXT}.`);
    if (file.size > IMPORT_MAX_BYTES) return alert("That file is too big (10 MB max).");
    void attachFile(user, note.id, file); // carries on even if you switch pages
  }

  async function open(file: NoteAttachment) {
    // Open the tab first (browsers block pop-ups opened after waiting), then point it at the file
    const tab = window.open("", "_blank");
    try {
      const url = await attachmentUrl(file);
      if (tab) tab.location.href = url;
    } catch {
      tab?.close();
      alert("Couldn't open that file. It may have been removed.");
    }
  }

  return (
    <div className="mt-4 border-t border-ink pt-3">
      <p className="kicker mb-2">Attached files</p>
      {files.length === 0 && !upload && <p className="text-sm text-text-muted">Lecture slides, a handout, a photo of the board… its text becomes searchable and the AI assistant can use it.</p>}
      <ul className="flex flex-col gap-2">
        {files.map((file) => (
          <li key={file.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control border border-border px-3 py-2 text-sm">
            <Paperclip size={15} aria-hidden="true" className="text-text-muted" />
            <span className="min-w-0 flex-1 truncate">
              {file.name} <span className="text-xs text-text-muted">· {formatBytes(file.size)} · {file.text ? `${file.text.length.toLocaleString()} characters of text` : "no text found"}</span>
            </span>
            <button type="button" onClick={() => open(file)} className="text-xs text-accent hover:underline">
              Open
            </button>
            {file.text && (
              <button type="button" onClick={() => onUseText(file.text)} className="text-xs text-accent hover:underline">
                Put text in note
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (user && window.confirm(`Remove "${file.name}" from this note? The file is deleted.`)) void removeAttachment(user, note.id, file);
              }}
              className="text-xs text-text-muted hover:text-danger"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      {upload && (
        <p className={`mt-2 font-hand text-lg ${upload.stage === "error" ? "text-danger" : "text-accent"}`}>
          {upload.stage === "uploading" && `uploading ${upload.fileName}… ${upload.percent}%`}
          {upload.stage === "reading" && `reading the text in ${upload.fileName}…`}
          {upload.stage === "error" && upload.error}
        </p>
      )}

      {files.length < MAX_ATTACHMENTS ? (
        <label className={`${secondaryButton} mt-2 inline-flex cursor-pointer items-center gap-2 ${upload && upload.stage !== "error" ? "pointer-events-none opacity-50" : ""}`}>
          <Paperclip size={15} aria-hidden="true" /> Attach a PDF, Word file or photo
          <input type="file" accept={IMPORT_ACCEPT} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} className="sr-only" />
        </label>
      ) : (
        <p className="mt-2 text-xs text-text-muted">This note has the maximum of {MAX_ATTACHMENTS} files.</p>
      )}
    </div>
  );
}
