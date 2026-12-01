import { addDays } from "@/lib/dates";

/*
  SM-2 spaced repetition (the algorithm behind Anki), with Anki's
  4-button style: Again / Hard / Good / Easy.

  Idea: every card has its own "ease" — how easy it is FOR YOU. Each time
  you remember a card, the gap until you see it again grows, multiplied by
  its ease. Easy cards fly away into the future; hard ones keep coming back.

  The fields this file works with (stored on every card):
    ease          starts at 2.5, never below 1.3
    intervalDays  current gap between reviews
    reps          how many times in a row you've remembered it
    lapses        how many times you've forgotten it (useful for stats)
    dueDate       "YYYY-MM-DD" — the card shows up for review on/after this day
*/

export type Grade = "again" | "hard" | "good" | "easy";

export type ReviewState = {
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  dueDate: string;
};

export const STARTING_EASE = 2.5;
const MIN_EASE = 1.3;

/** The state a brand-new card starts with: due straight away. */
export function newReviewState(today: string): ReviewState {
  return { ease: STARTING_EASE, intervalDays: 0, reps: 0, lapses: 0, dueDate: today };
}

/**
 * SM-2's ease formula. q is the answer quality from 0 (blackout) to 5 (perfect).
 * q = 5 → ease +0.10, q = 4 → no change, q = 3 → ease −0.14
 */
function adjustEase(ease: number, q: number): number {
  const newEase = ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  return Math.max(MIN_EASE, newEase);
}

/** Days until the next review for each answer (Again is 0: "see it again this session"). */
export function nextIntervals(state: ReviewState): Record<Grade, number> {
  // "Good" follows classic SM-2: 1 day, then 6 days, then interval × ease.
  const good =
    state.reps === 0 ? 1 : state.reps === 1 ? 6 : Math.round(state.intervalDays * state.ease);

  // "Hard" grows the gap only a little (×1.2), but never past Good.
  const hard = state.reps === 0 ? 1 : Math.min(good, Math.max(1, Math.round(state.intervalDays * 1.2)));

  // "Easy" jumps further than Good: at least one extra day, usually ×1.3.
  const easy = Math.max(good + 1, Math.round(good * 1.3));

  return { again: 0, hard, good, easy };
}

/** Apply one answer to a card and return its new review state. */
export function review(state: ReviewState, grade: Grade, today: string): ReviewState {
  if (grade === "again") {
    // Forgotten: start the run again, lower the ease (Anki uses −0.20), and
    // keep it due today so it comes back later in this session.
    return {
      ease: Math.max(MIN_EASE, state.ease - 0.2),
      intervalDays: 0,
      reps: 0,
      lapses: state.lapses + 1,
      dueDate: today,
    };
  }

  const intervalDays = nextIntervals(state)[grade];
  const quality = grade === "hard" ? 3 : grade === "good" ? 4 : 5; // map buttons to SM-2's 0–5 scale

  return {
    ease: adjustEase(state.ease, quality),
    intervalDays,
    reps: state.reps + 1,
    lapses: state.lapses,
    dueDate: addDays(today, intervalDays),
  };
}

/** Short label for a button: 0 → "Now", 1 → "1 day", 45 → "1.5 mo", 400 → "1.1 yr". */
export function formatInterval(days: number): string {
  if (days === 0) return "Now";
  if (days === 1) return "1 day";
  if (days < 30) return `${days} days`;
  if (days < 365) return `${(days / 30).toFixed(1).replace(".0", "")} mo`;
  return `${(days / 365).toFixed(1).replace(".0", "")} yr`;
}
