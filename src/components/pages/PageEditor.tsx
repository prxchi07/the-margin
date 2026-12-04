"use client";

import { use, useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckSquare, FileText, Heading, Image as ImageIcon, List, Megaphone, Table, Type } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { usePages, useSubjects } from "@/hooks/useStudyData";
import { celebrate } from "@/lib/celebrate";
import { MAX_ATTACHMENTS } from "@/lib/blocks";
import { attachFile, clearUploadProgress, removeAttachment, useUploadProgress } from "@/lib/noteAttachments";
import { IMPORT_ACCEPT, IMPORT_MAX_BYTES, IMPORT_TYPES_TEXT, looksImportable } from "@/lib/syllabusImport";
import { joinSpoken } from "@/lib/speech";
import {
  MAX_PAGE_CHARS, backspaceAtStart, changeBlock, childPages, insertAfter, moveBlock, newBlock, pagePath, pageSize, possibleParents, putBack, removeBlock,
  splitBlock, typedShortcut, type BlockType, type Page, type PageBlock,
} from "@/lib/pages";
import MicButton from "@/components/ui/MicButton";
import SubjectSelect from "@/components/ui/SubjectSelect";
import { cardClasses, inputClasses } from "@/components/ui/styles";
import BlockRow from "./BlockRow";
import NewPageButton from "./NewPageButton";
import PageTree from "./PageTree";

const SAVE_DELAY_MS = 800;

const tools: { type: BlockType; label: string; icon: typeof Type }[] = [
  { type: "text", label: "Text", icon: Type },
  { type: "heading", label: "Heading", icon: Heading },
  { type: "list", label: "List", icon: List },
  { type: "check", label: "Checklist", icon: CheckSquare },
  { type: "table", label: "Table", icon: Table },
  { type: "callout", label: "Callout", icon: Megaphone },
  { type: "file", label: "Photo or file", icon: ImageIcon },
  { type: "link", label: "Page link", icon: FileText },
];

export default function PageEditor({ params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = use(params);
  const { pages, loading } = usePages();
  if (loading) return <p className="text-sm text-text-muted">Opening page…</p>;
  const page = pages.find((p) => p.id === pageId);
  if (!page) {
    return (
      <div className={`${cardClasses} p-6 text-sm`}>
        <p>This page doesn&apos;t exist (it may have been deleted).</p>
        <Link href="/pages" className="mt-2 inline-block text-accent">All pages</Link>
      </div>
    );
  }
  // key: opening another page starts a fresh editor
  return <Editor key={page.id} page={page} pages={pages} />;
}

// savedAs: null = not saved yet; otherwise the updatedAt it was saved with
type Draft = { title: string; blocks: PageBlock[]; savedAs: string | null };

/*
  The editor works on a DRAFT and saves it by itself shortly after you stop
  typing (saving every letter would be hundreds of writes). It also saves
  when you leave the page or switch tabs, so nothing is lost.
*/
// compact = inside the notepad panel: no breadcrumb, no "pages inside". startAt = put the cursor there when it opens.
export function Editor({ page, pages, compact = false, startAt = null }: { page: Page; pages: Page[]; compact?: boolean; startAt?: number | null }) {
  const router = useRouter();
  const { user } = useAuth();
  const { allSubjects: subjects } = useSubjects(); // every semester\'s, so older things keep their subject
  const { updatePage, deletePage } = usePages();
  const upload = useUploadProgress(page.id);

  const [draft, setDraft] = useState<Draft | null>(null);
  /*
    Which version to show? The draft, until the stored page has caught up with it.
    (Dropping the draft the moment we save would show the OLD text for an instant,
    and a letter typed in that instant would be built on it.)
  */
  function newest(current: Draft | null): Draft {
    const caughtUp = current !== null && current.savedAs !== null && page.updatedAt >= current.savedAs;
    return current === null || caughtUp ? { title: page.title, blocks: page.blocks, savedAs: page.updatedAt } : current;
  }
  const shown = newest(draft);
  const dirty = draft !== null && draft.savedAs === null;
  const [active, setActive] = useState<string | null>(null); // the block you're in
  const [focus, setFocus] = useState<{ id: string; at: number } | null>(startAt !== null && page.blocks[0] ? { id: page.blocks[0].id, at: startAt } : null); // where to put the cursor next
  const [undo, setUndo] = useState<{ block: PageBlock; afterId: string | null } | null>(null); // the last deleted block and what was above it
  const [linking, setLinking] = useState(false);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const tooBig = pageSize(shown.blocks) > MAX_PAGE_CHARS;

  // ----- saving -----
  const save = useEffectEvent(() => {
    if (draft === null || !dirty || tooBig) return;
    const updatedAt = new Date().toISOString();
    updatePage(page.id, { title: draft.title, blocks: draft.blocks, updatedAt });
    setDraft((current) => (current === draft ? { ...draft, savedAs: updatedAt } : current)); // unless it changed meanwhile
  });
  useEffect(() => {
    if (draft === null || draft.savedAs !== null) return;
    const id = window.setTimeout(() => save(), SAVE_DELAY_MS);
    return () => window.clearTimeout(id); // another letter was typed: wait again
  }, [draft]);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") save(); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);
  // Leaving the editor: save whatever is left (a ref, because effects can't see the final state when unmounting)
  const unsaved = useRef<{ draft: Draft | null; tooBig: boolean }>({ draft: null, tooBig: false });
  const deleted = useRef(false);
  useEffect(() => {
    unsaved.current = { draft, tooBig };
  }, [draft, tooBig]);
  useEffect(() => {
    return () => {
      const left = unsaved.current;
      if (left.draft && left.draft.savedAs === null && !left.tooBig && !deleted.current) updatePage(page.id, { title: left.draft.title, blocks: left.draft.blocks, updatedAt: new Date().toISOString() });
    };
  }, [page.id, updatePage]);

  // Functional update: builds on the newest draft even if several changes happen at once
  function edit(change: (blocks: PageBlock[]) => PageBlock[]) {
    setDraft((current) => {
      const base = newest(current);
      return { ...base, blocks: change(base.blocks), savedAs: null };
    });
  }

  // ----- toolbar -----
  function addBlock(block: PageBlock) {
    const current = shown.blocks.find((b) => b.id === active);
    // An empty text line becomes the new block instead of leaving a gap above it
    const replace = current?.type === "text" && current.text === "";
    edit((blocks) => {
      const added = insertAfter(blocks, active, block);
      return replace ? added.filter((b) => b.id !== current.id) : added;
    });
    setActive(block.id);
    setFocus({ id: block.id, at: 0 });
  }

  function applyTool(type: BlockType) {
    setMessage("");
    if (type === "file") return fileInput.current?.click();
    if (type === "link") return setLinking(!linking);
    const current = shown.blocks.find((b) => b.id === active);
    const writing: BlockType[] = ["text", "heading", "list", "check", "callout"];
    // In a writing block, the writing tools CHANGE it (press List to turn this line into a list)
    if (current && writing.includes(current.type) && writing.includes(type) && current.type !== type) {
      edit((blocks) => changeBlock(blocks, current.id, type === "check" ? { type, done: false } : { type }));
      setFocus({ id: current.id, at: current.text.length });
    } else {
      addBlock(newBlock(type));
    }
  }

  function pickFile(file: File | undefined) {
    if (!file || !user) return;
    clearUploadProgress(page.id);
    if (!looksImportable(file)) return setMessage(`You can add ${IMPORT_TYPES_TEXT}.`);
    if (file.size > IMPORT_MAX_BYTES) return setMessage("That file is too big (10 MB max).");
    if ((page.attachments?.length ?? 0) >= MAX_ATTACHMENTS) return setMessage(`A page can hold ${MAX_ATTACHMENTS} files. Make a sub-page for more.`);
    const fileId = crypto.randomUUID();
    addBlock(newBlock("file", { fileId })); // the block appears now and fills in when the upload is done
    void attachFile(user, page.id, file, { collection: "pages", id: fileId });
  }

  function speak(words: string) {
    const target = shown.blocks.find((b) => b.id === active && "text" in b && !["table", "file", "link"].includes(b.type));
    if (target) {
      edit((blocks) => blocks.map((b) => (b.id === target.id ? { ...b, text: joinSpoken(b.text, words) } : b)));
    } else {
      const block = newBlock("text", { text: joinSpoken("", words) });
      edit((blocks) => insertAfter(blocks, active, block));
      setActive(block.id); // the next phrase continues in this block
    }
  }

  function removePage() {
    const inside = childPages(pages, page.id);
    const note = inside.length > 0 ? ` The ${inside.length} ${inside.length === 1 ? "page" : "pages"} inside it will move up one level.` : "";
    if (!window.confirm(`Delete "${shown.title || "Untitled"}" ? You can get it back from the Trash for 30 days.${note}`)) return;
    deleted.current = true;
    inside.forEach((child) => updatePage(child.id, { parentId: page.parentId }));
    deletePage(page.id);
    router.push(page.subjectId ? `/subjects/${page.subjectId}` : "/pages");
  }

  const path = pagePath(pages, page.id).slice(0, -1); // without this page itself
  const subject = subjects.find((s) => s.id === page.subjectId);
  const inside = childPages(pages, page.id);
  // Files whose block was deleted: offer to put them back or delete them for good
  const loose = (page.attachments ?? []).filter((file) => !shown.blocks.some((block) => block.fileId === file.id));

  return (
    <article>
      <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-sm text-text-muted">
        {!compact && <Link href="/pages" className="hover:text-accent">Pages</Link>}
        {!compact && subject && <> / <Link href={`/subjects/${subject.id}?tab=pages`} className="hover:text-accent">{subject.name}</Link></>}
        {!compact && path.map((step) => <span key={step.id}>/ <Link href={`/pages/${step.id}`} className="hover:text-accent">{step.title || "Untitled"}</Link></span>)}
        <span className="ml-auto font-hand text-lg text-success" role="status">{tooBig ? "" : dirty ? "saving…" : "saved ✓"}</span>
      </nav>

      <div className={`rounded-card border border-border border-l-2 border-l-margin bg-surface px-5 py-6 ${compact ? "" : "sm:px-10"}`}>
        <input
          value={shown.title}
          onChange={(e) => {
            const title = e.target.value;
            setDraft((current) => ({ ...newest(current), title, savedAs: null }));
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing || !shown.blocks[0]) return;
            e.preventDefault(); // otherwise this Enter would also type a new line in the block we move to
            setFocus({ id: shown.blocks[0].id, at: 0 });
          }}
          autoFocus={page.title === "" && startAt === null}
          placeholder="Untitled"
          aria-label="Page title"
          className={`w-full bg-transparent font-display text-3xl outline-none placeholder:text-text-muted ${compact ? "" : "sm:text-5xl"}`}
        />
        <div className="page-rule mb-5 mt-2" />

        <ul className="flex flex-col gap-2">
          {shown.blocks.map((block, i) => (
            <BlockRow
              key={block.id}
              block={block}
              number={i + 1}
              pages={pages}
              attachments={page.attachments ?? []}
              uploading={upload !== undefined && upload.stage !== "error"}
              focusAt={focus?.id === block.id ? focus.at : null}
              onFocus={() => setActive(block.id)}
              onChange={(changes) => {
                edit((blocks) => changeBlock(blocks, block.id, changes));
                if (changes.done) celebrate();
              }}
              onTyped={(text) => {
                setFocus(null); // the person is typing: stop steering the cursor
                const shortcut = block.type === "text" ? typedShortcut(text) : null;
                edit((blocks) => changeBlock(blocks, block.id, shortcut ?? { text }));
              }}
              onEnter={(cursor) => {
                const result = splitBlock(shown.blocks, block.id, cursor);
                edit(() => result.blocks);
                setFocus({ id: result.focusId, at: 0 });
              }}
              onBackspaceAtStart={() => {
                const result = backspaceAtStart(shown.blocks, block.id);
                if (!result) return false;
                edit(() => result.blocks);
                setFocus({ id: result.focusId, at: result.cursor });
                return true;
              }}
              onMove={(direction) => edit((blocks) => moveBlock(blocks, block.id, direction))}
              onRemove={() => {
                setUndo({ block, afterId: shown.blocks[i - 1]?.id ?? null });
                edit((blocks) => removeBlock(blocks, block.id));
              }}
            />
          ))}
        </ul>

        {/* Click the empty space under the text to carry on writing */}
        <button
          type="button"
          aria-label="Add a line at the end"
          className="mt-2 block h-16 w-full cursor-text"
          onClick={() => {
            const last = shown.blocks.at(-1);
            if (last?.type === "text" && last.text === "") return setFocus({ id: last.id, at: 0 });
            const block = newBlock("text");
            edit((blocks) => [...blocks, block]);
            setFocus({ id: block.id, at: 0 });
          }}
        />
      </div>

      {/* ---------- toolbar ---------- */}
      <div className="stick-tools sticky bottom-20 z-10 mx-auto mt-3 w-fit max-w-full rounded-card border border-ink bg-surface p-1.5 shadow-lg md:bottom-4">
        {linking && (
          <select
            autoFocus
            defaultValue=""
            aria-label="Page to link to"
            onChange={(e) => {
              if (e.target.value) addBlock(newBlock("link", { pageId: e.target.value }));
              setLinking(false);
            }}
            className={`${inputClasses} mb-1.5`}
          >
            <option value="">Link to which page?</option>
            {pages.filter((p) => p.id !== page.id).map((p) => <option key={p.id} value={p.id}>{p.title || "Untitled"}</option>)}
          </select>
        )}
        <div className="flex flex-wrap items-center justify-center gap-0.5" role="toolbar" aria-label="Add to page">
          {tools.map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              type="button"
              onMouseDown={(e) => e.preventDefault()} // keep the cursor in the block while pressing a tool
              onClick={() => applyTool(type)}
              aria-label={label}
              title={label}
              className="flex items-center gap-1.5 rounded-control px-2 py-1.5 text-sm hover:bg-accent-soft hover:text-accent"
            >
              <Icon size={17} aria-hidden="true" /> {!compact && <span className="hidden lg:inline">{label}</span>}
            </button>
          ))}
          <MicButton opens="up" label="this page" onWords={speak} />
          <input ref={fileInput} type="file" accept={IMPORT_ACCEPT} aria-label="Choose a photo or file" className="sr-only" tabIndex={-1} onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
      </div>

      <div className="mt-2 text-center text-sm" role="status">
        {undo && (
          <button type="button" onClick={() => { edit((blocks) => putBack(blocks, undo.block, undo.afterId)); setUndo(null); }} className="text-accent underline">Undo delete</button>
        )}
        {upload && upload.stage !== "error" && <p className="font-hand text-lg text-accent">{upload.stage === "uploading" ? `uploading ${upload.fileName}… ${upload.percent}%` : `reading the text in ${upload.fileName}…`}</p>}
        {upload?.stage === "error" && <p className="text-danger">{upload.error}</p>}
        {message && <p className="text-danger">{message}</p>}
        {tooBig && <p className="text-danger">This page is full, so it isn&apos;t saving. Move some of it to a new page.</p>}
      </div>

      {/* ---------- pages inside, and where this page lives ---------- */}
      {!compact && <section className={`${cardClasses} mt-6`}>
        <h2 className="kicker mb-3 border-b border-ink pb-1">Pages inside this one</h2>
        {inside.length > 0 && <div className="mb-3"><PageTree roots={inside} all={pages} /></div>}
        <NewPageButton subjectId={page.subjectId} parentId={page.id} label="New page inside" />
        <div className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <label className="text-text-muted">
            Subject
            <SubjectSelect subjects={subjects} value={page.subjectId} onChange={(subjectId) => updatePage(page.id, { subjectId })} />
          </label>
          <label className="text-text-muted">
            Inside page
            <select value={page.parentId ?? ""} onChange={(e) => updatePage(page.id, { parentId: e.target.value || null })} className={inputClasses}>
              <option value="">Not inside another page</option>
              {possibleParents(pages, page.id).map((p) => <option key={p.id} value={p.id}>{p.title || "Untitled"}</option>)}
            </select>
          </label>
        </div>
        {loose.length > 0 && (
          <ul className="mt-4 text-sm">
            <li className="kicker mb-1">Files not shown on the page</li>
            {loose.map((file) => (
              <li key={file.id} className="flex gap-3 py-1">
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <button type="button" onClick={() => edit((blocks) => [...blocks, newBlock("file", { fileId: file.id })])} className="text-accent">Put back</button>
                <button type="button" onClick={() => { if (user && window.confirm(`Delete "${file.name}"? This can't be undone.`)) void removeAttachment(user, page.id, file, "pages"); }} className="text-text-muted hover:text-danger">Delete file</button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={removePage} className="mt-4 text-sm text-text-muted hover:text-danger">Delete this page</button>
      </section>}
    </article>
  );
}
