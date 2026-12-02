"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { NotebookPen, Paperclip, Upload } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useNotes, usePages } from "@/hooks/useStudyData";
import { formatBytes } from "@/lib/blocks";
import { attachFile } from "@/lib/noteAttachments";
import { IMPORT_ACCEPT, IMPORT_MAX_BYTES, IMPORT_TYPES_TEXT, looksImportable } from "@/lib/syllabusImport";
import { createPage, newBlock, subjectPages } from "@/lib/pages";
import NewPageButton from "@/components/pages/NewPageButton";
import PageTree from "@/components/pages/PageTree";
import EmptyState from "@/components/ui/EmptyState";
import { cardClasses, secondaryButton } from "@/components/ui/styles";

/** Everything written or uploaded for one subject: pages, notes and files together. */
export default function SubjectPages({ subjectId }: { subjectId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { pages, loading, addPage } = usePages();
  const { notes } = useNotes();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  if (loading) return <p className="text-sm text-text-muted">Loading pages…</p>;

  const mine = subjectPages(pages, subjectId);
  const myNotes = notes.filter((note) => note.subjectId === subjectId);
  const files = [
    ...pages.filter((page) => page.subjectId === subjectId).flatMap((page) => (page.attachments ?? []).map((file) => ({ file, href: `/pages/${page.id}`, where: page.title || "Untitled" }))),
    ...myNotes.flatMap((note) => (note.attachments ?? []).map((file) => ({ file, href: `/notes?open=${note.id}`, where: note.title || "Untitled" }))),
  ];

  /** An uploaded file gets its own page (named after it), so there's room to write about it. */
  function uploadFile(file: File | undefined) {
    if (!file || !user) return;
    if (!looksImportable(file)) return setError(`You can upload ${IMPORT_TYPES_TEXT}.`);
    if (file.size > IMPORT_MAX_BYTES) return setError("That file is too big (10 MB max).");
    const fileId = crypto.randomUUID();
    const page = createPage({ title: file.name.replace(/\.[^.]+$/, ""), subjectId, parentId: null, blocks: [newBlock("file", { fileId }), newBlock("text")] });
    addPage(page);
    void attachFile(user, page.id, file, { collection: "pages", id: fileId });
    router.push(`/pages/${page.id}`);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <NewPageButton subjectId={subjectId} />
        <button type="button" onClick={() => input.current?.click()} className={`${secondaryButton} flex items-center gap-1.5`}>
          <Upload size={15} aria-hidden="true" /> Upload a file
        </button>
        <input ref={input} type="file" accept={IMPORT_ACCEPT} aria-label="Choose a file to upload" tabIndex={-1} className="sr-only" onChange={(e) => { uploadFile(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}

      {mine.length === 0 && myNotes.length === 0 && (
        <div className={cardClasses}><EmptyState>Write a page or upload slides, handouts and photos. They stay with this subject, and the assistant can read them.</EmptyState></div>
      )}
      {mine.length > 0 && (
        <section className={cardClasses}>
          <h2 className="kicker mb-2 border-b border-ink pb-1">Pages</h2>
          <PageTree roots={mine} all={pages.filter((page) => page.subjectId === subjectId)} />
        </section>
      )}
      {myNotes.length > 0 && (
        <section className={cardClasses}>
          <h2 className="kicker mb-2 border-b border-ink pb-1">Notes</h2>
          <ul>
            {myNotes.map((note) => (
              <li key={note.id}>
                <Link href={`/notes?open=${note.id}`} className="flex items-center gap-2 border-b border-rule px-2 py-2 text-sm hover:text-accent">
                  <NotebookPen size={16} aria-hidden="true" style={{ color: "var(--field-2)" }} />
                  <span className="min-w-0 flex-1 truncate">{note.title || "Untitled"}</span>
                  <span className="text-xs text-text-muted">{note.template}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {files.length > 0 && (
        <section className={cardClasses}>
          <h2 className="kicker mb-2 border-b border-ink pb-1">Files</h2>
          <ul>
            {files.map(({ file, href, where }) => (
              <li key={file.id}>
                <Link href={href} className="flex items-center gap-2 border-b border-rule px-2 py-2 text-sm hover:text-accent">
                  <Paperclip size={15} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{file.name} <span className="text-xs text-text-muted">in {where}</span></span>
                  <span className="text-xs text-text-muted">{formatBytes(file.size)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
