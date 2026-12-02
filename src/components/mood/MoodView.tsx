"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { moodLevels, supportNote } from "@/config/moods";
import { useFocusSessions, useMoods } from "@/hooks/useStudyData";
import { useToday } from "@/hooks/useToday";
import { moodPatterns, needsKindness } from "@/lib/mood";
import { monthGrid } from "@/lib/planner";
import { formatLongDate } from "@/lib/stats";
import { cardClasses, secondaryButton } from "@/components/ui/styles";
import MoodDetails from "./MoodDetails";
import MoodFace from "./MoodFace";
import MoodPicker from "./MoodPicker";

export default function MoodView() {
  const { moods, loading } = useMoods();
  const { sessions } = useFocusSessions();
  const today = useToday();
  const [chosen, setChosen] = useState<string | null>(null); // the day being edited, null = today
  const [month, setMonth] = useState<{ year: number; month: number } | null>(null);
  if (today === null || loading) return <p className="font-hand text-2xl text-text-muted">Turning to today…</p>;

  const date = chosen ?? today;
  const entry = moods.find((mood) => mood.date === date) ?? null;
  const shown = month ?? { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) };
  const step = (by: number) => {
    const next = new Date(shown.year, shown.month - 1 + by, 1); // fine: runs in a click handler
    setMonth({ year: next.getFullYear(), month: next.getMonth() + 1 });
  };

  const focusMinutes = new Map<string, number>();
  for (const session of sessions) focusMinutes.set(session.dateKey, (focusMinutes.get(session.dateKey) ?? 0) + session.minutes);
  const patterns = moodPatterns(moods, focusMinutes);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[3fr_2fr]">
      <section className={`${cardClasses} p-5`}>
        <h2 className="kicker mb-3 border-b border-ink pb-1">{date === today ? "Today" : formatLongDate(date)}</h2>
        <p className="mb-2 font-display text-2xl">How {date === today ? "are you" : "were you"} feeling?</p>
        <MoodPicker date={date} entry={entry} size={48} />
        {/* Details appear only after the one tap, so the tap alone is enough */}
        {entry && <MoodDetails key={entry.id} entry={entry} />}
        {needsKindness(moods, today) && (
          <p className="mt-5 rounded-card border-l-4 border-accent bg-accent-soft p-3 text-sm">
            {supportNote.text} <a href={`tel:${supportNote.phone}`} className="font-medium text-accent underline">{supportNote.phone}</a>
          </p>
        )}
      </section>

      <section className={`${cardClasses} p-5`}>
        <div className="mb-3 flex items-center border-b border-ink pb-1">
          <h2 className="kicker flex-1">{new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(shown.year, shown.month - 1, 1))}</h2>
          <button type="button" onClick={() => step(-1)} aria-label="Previous month" className={`${secondaryButton} px-1.5 py-0.5`}><ChevronLeft size={15} /></button>
          <button type="button" onClick={() => step(1)} aria-label="Next month" className={`${secondaryButton} ml-1 px-1.5 py-0.5`}><ChevronRight size={15} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-text-muted">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => <span key={i}>{day}</span>)}
          {monthGrid(shown.year, shown.month).flat().map((day, i) => {
            if (day === null) return <span key={i} />;
            const mood = moods.find((m) => m.date === day);
            const level = moodLevels.find((l) => l.level === mood?.level);
            return (
              <button
                key={i}
                type="button"
                disabled={day > today}
                onClick={() => setChosen(day === today ? null : day)}
                aria-label={`${formatLongDate(day)}: ${level?.label ?? "not logged"}`}
                aria-pressed={day === date}
                className={`flex aspect-square flex-col items-center justify-center rounded-control border disabled:opacity-30 ${day === date ? "border-accent" : "border-transparent hover:border-border"}`}
              >
                {mood && level ? <span style={{ color: level.colour }}><MoodFace level={mood.level} size={24} /></span> : <span>{Number(day.slice(8))}</span>}
              </button>
            );
          })}
        </div>

        <h2 className="kicker mb-2 mt-6 border-b border-ink pb-1">Patterns</h2>
        {patterns.length === 0 ? (
          <p className="text-sm text-text-muted">After a couple of weeks of entries, clear patterns show up here.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {patterns.map((pattern) => <li key={pattern}>{pattern}</li>)}
            <li className="text-xs text-text-muted">Two things happening together doesn&apos;t mean one causes the other.</li>
          </ul>
        )}
        <p className="mt-5 text-xs text-text-muted">Private to your account. The AI assistant and connected AI apps can&apos;t read this. It&apos;s a diary, not medical advice.</p>
      </section>
    </div>
  );
}
