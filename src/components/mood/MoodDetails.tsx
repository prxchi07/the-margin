"use client";

import { useState } from "react";
import { moodTags, sleepOptions } from "@/config/moods";
import { useMoods } from "@/hooks/useStudyData";
import { useChainedEdits } from "@/hooks/useChainedEdits";
import { changeMood, type MoodEntry } from "@/lib/mood";
import VoiceTextarea from "@/components/ui/VoiceTextarea";
import { chipClasses, inputClasses, primaryButton } from "@/components/ui/styles";

/** Optional extras for a day: sleep, tags and a line or two. */
export default function MoodDetails({ entry }: { entry: MoodEntry }) {
  const { saveMood } = useMoods();
  const chain = useChainedEdits(entry); // quick taps on several tags build on each other
  const [note, setNote] = useState(entry.note);

  const save = (change: (current: MoodEntry) => Partial<MoodEntry>) =>
    saveMood(chain((current) => changeMood(current, current.date, change(current), new Date().toISOString())));

  return (
    <div className="mt-5 flex flex-col gap-4">
      <div role="group" aria-label="Sleep">
        <p className="kicker mb-1">Slept (optional)</p>
        {sleepOptions.map(({ hours, label }) => (
          <button key={hours} type="button" aria-pressed={entry.sleep === hours} onClick={() => save((c) => ({ sleep: c.sleep === hours ? null : hours }))} className={chipClasses(entry.sleep === hours)}>
            {label}
          </button>
        ))}
      </div>
      <div role="group" aria-label="What describes it">
        <p className="kicker mb-1">What describes it? (optional)</p>
        <div className="flex flex-wrap gap-1">
          {moodTags.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={entry.tags.includes(tag)}
              onClick={() => save((c) => ({ tags: c.tags.includes(tag) ? c.tags.filter((t) => t !== tag) : [...c.tags, tag] }))}
              className={`rounded-full border px-3 py-0.5 text-sm ${entry.tags.includes(tag) ? "border-accent bg-accent-soft text-accent" : "border-border text-text-muted"}`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
      <div>
        <VoiceTextarea value={note} onText={setNote} rows={3} maxLength={2000} placeholder="Anything you want to remember about today" aria-label="Mood note" className={inputClasses} />
        <button type="button" disabled={note === entry.note} onClick={() => save(() => ({ note }))} className={`${primaryButton} mt-2 py-1.5`}>
          {note === entry.note ? "Saved" : "Save note"}
        </button>
      </div>
    </div>
  );
}
