"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutList, Maximize2, PawPrint, Plus, Smile, Sparkles, X } from "lucide-react";
import AssistantView from "@/components/assistant/AssistantView";
import { useMoods } from "@/hooks/useStudyData";
import { useToday } from "@/hooks/useToday";
import Notepad, { useNotepadHref } from "./Notepad";
import { MoodPanel, PetPanel } from "./panels";

type ToolId = "notepad" | "ai" | "mood" | "pet";
// Please keep this to four: the point of the right side is that it stays small
const icons = [
  { id: "ai", label: "Ask AI", icon: Sparkles, page: "/assistant" },
  { id: "mood", label: "Mood", icon: Smile, page: "/mood" },
  { id: "pet", label: "Pet", icon: PawPrint, page: "/pet" },
] as const;

/*
  Small tools at the right edge: a notepad tab and three little icons. Each
  opens the same panel, which stays open while you move between pages
  (this component lives in the layout, so it isn't rebuilt).
*/
export default function SideTools() {
  const pathname = usePathname();
  const today = useToday();
  const { moods, loading } = useMoods();
  const notepadHref = useNotepadHref();
  const [open, setOpen] = useState<ToolId | null>(null);
  const [usedAi, setUsedAi] = useState(false); // once opened, the chat is kept (hidden), so closing the panel doesn't lose it
  const [unfolded, setUnfolded] = useState(false); // phones: are the icons showing?

  const moodDue = !loading && today !== null && !moods.some((mood) => mood.date === today);
  const toggle = (id: ToolId) => {
    setOpen(open === id ? null : id);
    if (id === "ai") setUsedAi(true);
    setUnfolded(false);
  };
  const tool = icons.find((icon) => icon.id === open);
  const title = open === "notepad" ? "Notepad" : tool?.label;
  const largerHref = open === "notepad" ? notepadHref : (tool?.page ?? null);
  // A tool's own page already shows it full size
  const onOwnPage = tool?.page === pathname;
  const panelOpen = open !== null && !onOwnPage;
  const round = "relative grid h-10 w-10 place-items-center rounded-full border border-border bg-surface text-text-muted shadow-sm transition-transform hover:-translate-x-0.5 hover:text-accent";

  return (
    <>
      <div className={`fixed right-0 top-1/3 z-[16] flex flex-col items-end gap-2 max-md:bottom-20 max-md:top-auto ${panelOpen ? "hidden" : ""}`}>
        <div className={`flex flex-col items-end gap-2 ${unfolded ? "" : "max-md:hidden"}`}>
          <button type="button" data-tour="notepad" onClick={() => toggle("notepad")} className="notepad-tab rounded-l-card border border-r-0 border-border flex h-32 w-11 items-center justify-center pl-2 transition-transform hover:-translate-x-1">
            <span className="rotate-180 font-hand text-2xl leading-none text-accent [writing-mode:vertical-rl]">Notepad</span>
          </button>
          <div className="flex flex-col gap-2 pr-1.5">
            {icons.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" data-tour={`tool-${id}`} onClick={() => toggle(id)} aria-label={label} title={label} className={round}>
                <Icon size={18} aria-hidden="true" />
                {id === "mood" && moodDue && <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-surface" style={{ background: "var(--field-1)" }} aria-label="not logged today" role="img" />}
              </button>
            ))}
            {/* Phones have no sidebar, so settings and the rest are reached from here */}
            <Link href="/more" onClick={() => setUnfolded(false)} aria-label="Settings and all pages" className={`${round} md:hidden`}><LayoutList size={18} aria-hidden="true" /></Link>
          </div>
        </div>
        <button type="button" data-tour="tools" onClick={() => setUnfolded(!unfolded)} aria-expanded={unfolded} aria-label="Notepad and tools" className={`${round} mr-1.5 h-11 w-11 md:hidden`}>
          <Plus size={20} aria-hidden="true" className={`transition-transform ${unfolded ? "rotate-45" : ""}`} />
        </button>
      </div>

      <aside
        data-open={panelOpen}
        aria-label={title}
        className={`side-panel fixed inset-y-0 right-0 z-[18] flex w-full max-w-sm flex-col border-l-2 border-margin bg-bg shadow-xl max-md:bottom-16 ${panelOpen ? "" : "hidden"}`}
      >
        <header className="flex items-center gap-1 border-b border-ink px-4 py-2">
          <h2 className="flex-1 font-display text-2xl">{title}</h2>
          {largerHref && <Link href={largerHref} onClick={() => setOpen(null)} className="flex items-center gap-1 rounded-control px-2 py-1 text-xs text-text-muted hover:text-accent"><Maximize2 size={14} aria-hidden="true" /> Open larger</Link>}
          <button type="button" onClick={() => setOpen(null)} aria-label={`Close ${title}`} className="grid h-8 w-8 place-items-center rounded-control hover:bg-surface-muted"><X size={17} aria-hidden="true" /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {open === "notepad" && <Notepad />}
          {open === "mood" && !onOwnPage && <MoodPanel />}
          {open === "pet" && !onOwnPage && <PetPanel />}
          {usedAi && pathname !== "/assistant" && <div hidden={open !== "ai"}><AssistantView /></div>}
        </div>
      </aside>
    </>
  );
}
