"use client";

import VoiceTextarea from "@/components/ui/VoiceTextarea";
import { celebrate } from "@/lib/celebrate";
import { useState } from "react";
import { useBoard, useSubjects } from "@/hooks/useStudyData";
import { useToday } from "@/hooks/useToday";
import type { BoardItem, BoardStatus } from "@/lib/blocks";
import type { Subject } from "@/lib/subjects";
import { boardColumns, columnItems, neighbourStatus, safeLink } from "@/lib/blocks";
import { formatDueLabel } from "@/lib/dates";
import SubjectSelect, { subjectName } from "@/components/ui/SubjectSelect";
import { cardClasses, inputClasses, primaryButton, secondaryButton } from "@/components/ui/styles";

/*
  A kanban board: three columns, cards move with ← / → buttons.
  (Buttons instead of drag-and-drop: they work with a keyboard and on phones.)
*/
export default function BoardView({ boardName }: { boardName: string }) {
  const { items, loading, addItem, updateItem, deleteItem } = useBoard();
  const { allSubjects: subjects } = useSubjects(); // every semester\'s, so older things keep their subject
  const today = useToday();

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  if (today === null || loading) return <p className="text-sm text-text-muted">Loading board…</p>;

  /** New position at the bottom of a column. */
  function bottomOrder(status: BoardStatus) {
    const column = columnItems(items, status);
    return column.length === 0 ? 0 : column[column.length - 1].order + 1;
  }

  function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim() === "") return;
    const item: BoardItem = {
      id: crypto.randomUUID(),
      title: title.trim(),
      status: "todo",
      dueDate: dueDate || null,
      subjectId,
      link: "",
      notes: "",
      order: bottomOrder("todo"),
      createdAt: new Date().toISOString(),
    };
    addItem(item);
    setTitle("");
    setDueDate("");
  }

  function move(item: BoardItem, direction: -1 | 1) {
    const status = neighbourStatus(item.status, direction);
    if (status === null) return;
    updateItem(item.id, { status, order: bottomOrder(status) });
    if (status === "done") celebrate();
  }

  return (
    <>
      <form onSubmit={handleAdd} className={`${cardClasses} mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[3fr_1fr_1.5fr_auto]`}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Add to ${boardName.toLowerCase()}…`} aria-label="Title" className={inputClasses} />
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" className={inputClasses} />
        <SubjectSelect subjects={subjects} value={subjectId} onChange={setSubjectId} />
        <button type="submit" className={primaryButton}>
          Add
        </button>
      </form>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {boardColumns.map((column) => {
          const columnList = columnItems(items, column.status);
          return (
            <section key={column.status} className="rounded-card bg-surface-muted p-2">
              <h2 className="px-2 py-1 text-sm font-medium">
                {column.label} <span className="font-normal text-text-muted">{columnList.length}</span>
              </h2>
              <ul className="flex flex-col gap-2">
                {columnList.map((item) => {
                  const overdue = item.dueDate !== null && item.dueDate < today && item.status !== "done";
                  return (
                    <li key={item.id} className="rounded-control border border-border bg-surface p-3 text-sm">
                      <button type="button" onClick={() => setOpenId(openId === item.id ? null : item.id)} className="block w-full text-left">
                        <span className={item.status === "done" ? "text-text-muted line-through" : "font-medium"}>{item.title}</span>
                        <span className="mt-1 block text-xs text-text-muted">
                          {item.dueDate && <span className={overdue ? "text-danger" : ""}>{formatDueLabel(item.dueDate, today)}</span>}
                          {item.dueDate && item.subjectId && " · "}
                          {subjectName(subjects, item.subjectId)}
                        </span>
                      </button>
                      {item.link && (
                        // rel="noopener noreferrer": the opened site can't control this tab
                        <a href={item.link} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-xs text-accent">
                          {item.link.replace(/^https?:\/\//, "")}
                        </a>
                      )}
                      <div className="mt-2 flex gap-1">
                        <button type="button" onClick={() => move(item, -1)} disabled={item.status === "todo"} aria-label={`Move "${item.title}" left`} className={`${secondaryButton} px-2 py-1 text-xs`}>
                          ←
                        </button>
                        <button type="button" onClick={() => move(item, 1)} disabled={item.status === "done"} aria-label={`Move "${item.title}" right`} className={`${secondaryButton} px-2 py-1 text-xs`}>
                          →
                        </button>
                      </div>
                      {openId === item.id && (
                        <BoardItemDetails
                          item={item}
                          subjects={subjects}
                          onSave={(changes) => {
                            updateItem(item.id, changes);
                            setOpenId(null);
                          }}
                          onDelete={() => deleteItem(item.id)}
                        />
                      )}
                    </li>
                  );
                })}
                {columnList.length === 0 && <li className="px-2 pb-2 text-xs text-text-muted">Empty</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

type DetailsProps = {
  item: BoardItem;
  subjects: Subject[];
  onSave: (changes: Partial<BoardItem>) => void;
  onDelete: () => void;
};

// The edit panel that opens under a card
function BoardItemDetails({ item, subjects, onSave, onDelete }: DetailsProps) {
  const [title, setTitle] = useState(item.title);
  const [dueDate, setDueDate] = useState(item.dueDate ?? "");
  const [subjectId, setSubjectId] = useState(item.subjectId);
  const [link, setLink] = useState(item.link);
  const [notes, setNotes] = useState(item.notes);
  const [error, setError] = useState("");

  function save() {
    if (title.trim() === "") {
      setError("Title can't be empty.");
      return;
    }
    const cleanLink = safeLink(link);
    if (link.trim() !== "" && cleanLink === "") {
      setError("That link doesn't look like a web address.");
      return;
    }
    onSave({ title: title.trim(), dueDate: dueDate || null, subjectId, link: cleanLink, notes: notes.trim() });
  }

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" className={inputClasses} />
      <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" className={inputClasses} />
      <SubjectSelect subjects={subjects} value={subjectId} onChange={setSubjectId} />
      <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link (GitHub, slides…)" aria-label="Link" className={inputClasses} />
      <VoiceTextarea value={notes} onText={setNotes} placeholder="Notes" aria-label="Notes" rows={3} className={inputClasses} />
      {error && <p className="text-xs text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={save} className={`${primaryButton} py-1.5`}>
          Save
        </button>
        <button
          type="button"
          onClick={() => {
            onDelete();
          }}
          className={`${secondaryButton} ml-auto py-1.5 hover:text-danger`}
        >
          Delete
        </button>
      </div>
    </div>
  );
}
