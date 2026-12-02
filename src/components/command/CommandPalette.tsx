"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { allNavItemsFor } from "@/config/navigation";
import { useLook } from "@/hooks/useLook";
import { extrasFor } from "@/config/themes";
import { usePages, useProfile, useTasks } from "@/hooks/useStudyData";
import { useToday } from "@/hooks/useToday";
import { parseQuickAdd } from "@/lib/quickAdd";
import { createTask } from "@/lib/tasks";
import { formatDueLabel } from "@/lib/dates";

type Option = { key: string; label: string; detail?: string; run: () => void };

/*
  The quick bar: Ctrl+K (⌘K on a Mac) from anywhere.
    - type a page name → Enter jumps there
    - type a task ("DBMS quiz friday high") → Enter adds it with quick add
  Arrow keys move, Esc closes.
*/
export default function CommandPalette() {
  const router = useRouter();
  const { profile } = useProfile();
  const { field } = useLook();
  const { saveTask } = useTasks();
  const { pages: userPages } = usePages();
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const [added, setAdded] = useState("");

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault(); // stop the browser's own Ctrl+K (search bar)
      setOpen(!open);
      setText("");
      setIndex(0);
      setAdded("");
    } else if (event.key === "Escape" && open) {
      setOpen(false);
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!open || today === null) return null;

  const themeNames = extrasFor(profile.theme).navLabels;
  const query = text.trim().toLowerCase();
  const pages: Option[] = allNavItemsFor(field.blocks, field.trackerLabel)
    .map((item) => ({ ...item, label: themeNames[item.href] ?? item.label }))
    .filter((item) => query === "" || item.label.toLowerCase().includes(query))
    .map((item) => ({ key: item.href, label: item.label, detail: "page", run: () => router.push(item.href) }));
  // Your own pages, found by title (only once you've typed something)
  if (query !== "") {
    const mine = userPages.filter((page) => page.title.toLowerCase().includes(query)).slice(0, 3);
    pages.push(...mine.map((page) => ({ key: page.id, label: page.title, detail: "your page", run: () => router.push(`/pages/${page.id}`) })));
  }
  // Matching pages come first (typing "grad" + Enter opens Grades); "Add task" goes
  // first only when nothing matches, so a typed task is one Enter away.
  const options: Option[] = [];
  if (query !== "") {
    const parsed = parseQuickAdd(text, today);
    options.push({
      key: "add-task",
      label: `Add task: ${parsed.title}`,
      detail: [parsed.dueDate ? `due ${formatDueLabel(parsed.dueDate, today)}` : "", parsed.priority ? `${parsed.priority} priority` : ""].filter(Boolean).join(" · "),
      run: () => {
        saveTask(createTask({ title: parsed.title, dueDate: parsed.dueDate ?? today, priority: parsed.priority ?? "medium", subject: "", repeat: "none" }));
        setAdded(`Added "${parsed.title}"`);
        setText("");
      },
    });
  }
  if (pages.length > 0 && options.length > 0) options.unshift(...pages.slice(0, 5));
  else options.push(...pages);
  const selected = Math.min(index, options.length - 1);

  function choose(option: Option | undefined) {
    if (!option) return;
    option.run();
    if (option.key !== "add-task") setOpen(false);
  }

  return (
    // A dimmed backdrop; clicking it closes the bar
    <div className="fixed inset-0 z-30 flex items-start justify-center bg-black/30 px-4 pt-[15vh]" onClick={() => setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Quick bar" onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-card border border-ink bg-surface shadow-xl">
        <input
          autoFocus
          value={text}
          onChange={(e) => { setText(e.target.value); setIndex(0); setAdded(""); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setIndex(Math.min(selected + 1, options.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setIndex(Math.max(selected - 1, 0)); }
            if (e.key === "Enter") { e.preventDefault(); choose(options[selected]); }
          }}
          placeholder="Go to a page, or type a task: DBMS quiz friday high"
          aria-label="Quick bar"
          className="w-full border-b border-border bg-transparent px-4 py-3 font-display text-xl outline-none"
        />
        <ul role="listbox" className="max-h-80 overflow-y-auto py-1">
          {options.map((option, i) => (
            <li key={option.key} role="option" aria-selected={i === selected}>
              <button
                type="button"
                onMouseEnter={() => setIndex(i)}
                onClick={() => choose(option)}
                className={`flex w-full items-center gap-2 px-4 py-2 text-left text-sm ${i === selected ? "bg-accent-soft" : ""}`}
              >
                {option.key === "add-task" && <Plus size={15} aria-hidden="true" className="text-accent" />}
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.detail && <span className="kicker shrink-0">{option.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
        {added && <p className="border-t border-border px-4 py-2 font-hand text-lg text-success">{added} ✓</p>}
        <p className="border-t border-border px-4 py-1.5 text-[11px] text-text-muted">↑↓ to move · Enter to choose · Esc to close</p>
      </div>
    </div>
  );
}
