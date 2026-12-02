"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, FileText, Minus, Paperclip, Plus, Trash2 } from "lucide-react";
import { formatBytes, type NoteAttachment } from "@/lib/blocks";
import { attachmentUrl } from "@/lib/noteAttachments";
import { columnTotals, resizeTable, setCell, type Page, type PageBlock } from "@/lib/pages";

type BlockRowProps = {
  block: PageBlock;
  number: number; // 1, 2, 3… for screen readers
  pages: Page[];
  attachments: NoteAttachment[];
  uploading: boolean; // is a file being uploaded to this page right now?
  focusAt: number | null; // put the cursor here (null = leave it alone)
  onFocus: () => void;
  onChange: (changes: Partial<PageBlock>) => void;
  onTyped: (text: string) => void;
  onEnter: (cursor: number) => void;
  onBackspaceAtStart: () => boolean; // true = it was handled
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
};

const writingStyles: Record<string, string> = {
  text: "text-base leading-relaxed",
  heading: "font-display text-3xl leading-tight",
  list: "text-base leading-relaxed",
  check: "text-base leading-relaxed",
  callout: "text-base leading-relaxed",
};
const placeholders: Record<string, string> = { text: "Type here…", heading: "Heading", list: "List item", check: "To do", callout: "Something important" };

/** One block of a page, with small buttons to move or delete it. */
export default function BlockRow(props: BlockRowProps) {
  const { block, number, onMove, onRemove, onFocus } = props;
  const smallButton = "grid h-7 w-7 place-items-center rounded text-text-muted hover:bg-surface-muted hover:text-text";
  return (
    <li className="group flex items-start gap-2" onFocus={onFocus}>
      <div className="min-w-0 flex-1">
        {block.type === "table" ? <TableBlock {...props} /> : block.type === "file" ? <FileBlock {...props} /> : block.type === "link" ? <LinkBlock {...props} /> : <WritingBlock {...props} />}
      </div>
      {/* Computers: when you hover or tab into the row. Touch screens: only for the block you're in, so text keeps the full width */}
      <div className="flex shrink-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:none)]:hidden [@media(hover:none)]:group-focus-within:flex">
        <button type="button" onClick={() => onMove(-1)} aria-label={`Move block ${number} up`} className={smallButton}><ArrowUp size={14} /></button>
        <button type="button" onClick={() => onMove(1)} aria-label={`Move block ${number} down`} className={smallButton}><ArrowDown size={14} /></button>
        <button type="button" onClick={onRemove} aria-label={`Delete block ${number}`} className={smallButton}><Trash2 size={14} /></button>
      </div>
    </li>
  );
}

function WritingBlock({ block, number, focusAt, onChange, onTyped, onEnter, onBackspaceAtStart }: BlockRowProps) {
  const box = useRef<HTMLTextAreaElement>(null);

  // Grow the box to fit its text (a textarea doesn't do this by itself)
  useEffect(() => {
    if (!box.current) return;
    box.current.style.height = "auto";
    box.current.style.height = `${box.current.scrollHeight}px`;
  }, [block.text, block.type]);

  useEffect(() => {
    if (focusAt === null || !box.current) return;
    box.current.focus();
    box.current.setSelectionRange(focusAt, focusAt);
  }, [focusAt]);

  return (
    <div className={`flex items-start gap-2 ${block.type === "callout" ? "rounded-card border-l-4 bg-sticky px-3 py-2 text-sticky-text" : ""}`} style={block.type === "callout" ? { borderColor: "var(--field-1)" } : undefined}>
      {block.type === "list" && <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "var(--field-1)" }} />}
      {block.type === "check" && (
        <input type="checkbox" checked={block.done ?? false} onChange={(e) => onChange({ done: e.target.checked })} aria-label={`Done: ${block.text || "to do"}`} className="mt-1.5 h-4 w-4 shrink-0 accent-accent" />
      )}
      <textarea
        ref={box}
        rows={1}
        value={block.text}
        placeholder={placeholders[block.type]}
        aria-label={`Block ${number}: ${placeholders[block.type]}`}
        onChange={(e) => onTyped(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return; // Enter is choosing a word in a Hindi/Japanese… keyboard
          const { selectionStart, selectionEnd } = e.currentTarget;
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onEnter(selectionStart);
          } else if (e.key === "Backspace" && selectionStart === 0 && selectionEnd === 0 && onBackspaceAtStart()) {
            e.preventDefault();
          }
        }}
        className={`w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-text-muted ${writingStyles[block.type]} ${block.done ? "text-text-muted line-through" : ""}`}
      />
    </div>
  );
}

function TableBlock({ block, number, onChange }: BlockRowProps) {
  const rows = block.rows ?? [];
  const width = rows[0]?.cells.length ?? 0;
  const resize = (dRows: number, dColumns: number) => {
    const next = resizeTable(rows, rows.length + dRows, width + dColumns);
    // Shrinking only cuts the last row or column; ask first if something is written there
    const lost = dRows < 0 ? rows.at(-1)?.cells : dColumns < 0 ? rows.map((row) => row.cells.at(-1) ?? "") : [];
    if (lost?.some((cell) => cell.trim() !== "") && !window.confirm("That part of the table has text in it. Remove it?")) return;
    onChange({ rows: next });
  };
  const button = "flex items-center gap-1 rounded border border-border px-2 py-0.5 text-xs text-text-muted hover:text-text disabled:opacity-40";
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.cells.map((cell, c) => (
                <td key={c} className="border border-border p-0">
                  <input
                    value={cell}
                    onChange={(e) => onChange({ rows: setCell(rows, r, c, e.target.value) })}
                    aria-label={`Table ${number}, row ${r + 1}, column ${c + 1}`}
                    className={`w-full min-w-24 bg-transparent px-2 py-1.5 outline-none focus:bg-accent-soft ${r === 0 ? "font-medium" : ""}`}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {block.total && (
          <tfoot>
            <tr>
              {columnTotals(rows).map((sum, c) => (
                <td key={c} className="border border-border bg-surface-muted px-2 py-1.5 font-medium">{sum !== null ? `Total ${sum}` : ""}</td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
      <div className="mt-1 flex flex-wrap gap-1">
        <button type="button" onClick={() => resize(1, 0)} className={button}><Plus size={12} /> row</button>
        <button type="button" onClick={() => resize(0, 1)} className={button}><Plus size={12} /> column</button>
        <button type="button" onClick={() => resize(-1, 0)} disabled={rows.length <= 1} className={button}><Minus size={12} /> row</button>
        <button type="button" onClick={() => resize(0, -1)} disabled={width <= 1} className={button}><Minus size={12} /> column</button>
        <button type="button" onClick={() => onChange({ total: !block.total })} aria-pressed={block.total ?? false} className={button}>{block.total ? "✓ " : ""}total</button>
      </div>
    </div>
  );
}

function FileBlock({ block, attachments, uploading }: BlockRowProps) {
  const file = attachments.find((attachment) => attachment.id === block.fileId);
  const [url, setUrl] = useState("");
  const isPhoto = file?.contentType.startsWith("image/") ?? false;

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    attachmentUrl(file).then((link) => { if (!cancelled) setUrl(link); }).catch(() => {});
    return () => { cancelled = true; };
  }, [file]);

  if (!file) return <p className="rounded-control border border-dashed border-border px-3 py-2 text-sm text-text-muted">{uploading ? "Adding your file…" : "This file isn't here any more. You can delete this block."}</p>;
  return (
    <figure>
      {isPhoto && url && (
        // A private, temporary link: Next's image optimiser can't (and shouldn't) fetch and cache it
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={file.name} className="max-h-96 rounded-card border border-border" />
      )}
      <figcaption>
        <a href={url || undefined} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-2 rounded-control border border-border px-3 py-2 text-sm hover:text-accent">
          <Paperclip size={15} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">{file.name}</span>
          <span className="text-xs text-text-muted">{formatBytes(file.size)}</span>
        </a>
      </figcaption>
    </figure>
  );
}

function LinkBlock({ block, pages }: BlockRowProps) {
  const target = pages.find((page) => page.id === block.pageId);
  if (!target) return <p className="rounded-control border border-dashed border-border px-3 py-2 text-sm text-text-muted">That page was deleted.</p>;
  return (
    <Link href={`/pages/${target.id}`} className="flex items-center gap-2 rounded-control border border-border px-3 py-2 text-sm hover:text-accent">
      <FileText size={16} aria-hidden="true" style={{ color: "var(--field-1)" }} /> {target.title || "Untitled"}
    </Link>
  );
}
