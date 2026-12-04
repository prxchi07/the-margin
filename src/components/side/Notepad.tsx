"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { usePages, useSubjects } from "@/hooks/useStudyData";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { createPage, newBlock, type Page } from "@/lib/pages";
import { Editor } from "@/components/pages/PageEditor";
import SubjectSelect from "@/components/ui/SubjectSelect";
import VoiceTextarea from "@/components/ui/VoiceTextarea";
import { inputClasses, secondaryButton } from "@/components/ui/styles";

const KEY = "studyhub.notepad"; // which page the notepad shows, on this device
const RECENT = 8;

/** The full-size address of the page in the notepad (null = none yet). */
export function useNotepadHref(): string | null {
  const [id] = useLocalStorage<string | null>(KEY, null);
  const { pages } = usePages();
  return pages.some((page) => page.id === id) ? `/pages/${id}` : null;
}

/*
  The notepad is a small window onto ordinary pages: start typing and a page is
  made, so everything written here is also under Pages (and in its subject).
*/
export default function Notepad() {
  const pathname = usePathname();
  const { pages, loading, addPage, updatePage } = usePages();
  const { allSubjects: subjects } = useSubjects(); // every semester\'s, so older things keep their subject
  const [id, setId] = useLocalStorage<string | null>(KEY, null);
  // The page just started here. Shown straight from memory until the database list has it
  // too; waiting even a moment would send the next letters to the wrong place.
  const [fresh, setFresh] = useState<Page | null>(null);
  if (loading) return <p className="text-sm text-text-muted">Finding your notes…</p>;

  const page = pages.find((p) => p.id === id) ?? (fresh?.id === id ? fresh : null);
  const recent = [...pages].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).slice(0, RECENT);

  function start(text: string) {
    const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date());
    // On a subject's page, the note starts in that subject
    const subjectId = subjects.find((subject) => pathname === `/subjects/${subject.id}`)?.id ?? null;
    const started = createPage({ title: `Note · ${day}`, subjectId, parentId: null, blocks: [newBlock("text", { text })] });
    addPage(started);
    setFresh(started);
    setId(started.id);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <select value={page?.id ?? ""} onChange={(e) => setId(e.target.value || null)} aria-label="Note in the notepad" className={inputClasses}>
          <option value="">New note</option>
          {page && !recent.includes(page) && <option value={page.id}>{page.title || "Untitled"}</option>}
          {recent.map((p) => <option key={p.id} value={p.id}>{p.title || "Untitled"}</option>)}
        </select>
        <button type="button" onClick={() => setId(null)} aria-label="Start a new note" title="New note" className={`${secondaryButton} shrink-0 px-2.5`}><Plus size={16} aria-hidden="true" /></button>
      </div>

      {page === null ? (
        <>
          <VoiceTextarea autoFocus value="" onText={(text) => { if (text.trim() !== "") start(text); }} rows={12} placeholder="Start typing or speak…" aria-label="New note" className={`${inputClasses} ruled resize-none text-base leading-8`} />
          <p className="text-xs text-text-muted">Saves by itself. Find it later under Pages.</p>
        </>
      ) : pathname === `/pages/${page.id}` ? (
        <p className="text-sm text-text-muted">This note is already open on the left. Pick another one, or start a new note.</p>
      ) : (
        <>
          {/* startAt: carry on typing exactly where you were */}
          <Editor key={page.id} page={page} pages={pages} compact startAt={fresh?.id === page.id ? fresh.blocks[0].text.length : null} />
          <SubjectSelect subjects={subjects} value={page.subjectId} onChange={(subjectId) => updatePage(page.id, { subjectId })} />
        </>
      )}
    </div>
  );
}
