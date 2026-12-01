import { describe, expect, it } from "vitest";
import { formatInterval, newReviewState, nextIntervals, review } from "@/lib/sm2";

describe("SM-2 spaced repetition", () => {
  it("follows 1 day → 6 days → interval × ease for Good", () => {
    let state = newReviewState("2026-12-01");
    state = review(state, "good", "2026-12-01");
    expect(state.intervalDays).toBe(1);
    expect(state.dueDate).toBe("2026-12-02");
    state = review(state, "good", "2026-12-02");
    expect(state.intervalDays).toBe(6);
    state = review(state, "good", "2026-12-08");
    expect(state.intervalDays).toBe(15); // 6 × 2.5
    expect(state.ease).toBe(2.5); // Good doesn't change the ease
  });

  it("resets on Again, lowers the ease and keeps the card due today", () => {
    const learned = review(review(newReviewState("2026-12-01"), "good", "2026-12-01"), "good", "2026-12-02");
    const forgotten = review(learned, "again", "2026-12-08");
    expect(forgotten.reps).toBe(0);
    expect(forgotten.lapses).toBe(1);
    expect(forgotten.ease).toBeCloseTo(2.3);
    expect(forgotten.dueDate).toBe("2026-12-08");
  });

  it("never lets the ease drop below 1.3", () => {
    let state = newReviewState("2026-12-01");
    for (let i = 0; i < 20; i++) state = review(state, "again", "2026-12-01");
    expect(state.ease).toBe(1.3);
  });

  it("orders the buttons: Hard ≤ Good < Easy", () => {
    const state = { ease: 2.5, intervalDays: 10, reps: 3, lapses: 0, dueDate: "2026-12-01" };
    const intervals = nextIntervals(state);
    expect(intervals.hard).toBeLessThanOrEqual(intervals.good);
    expect(intervals.easy).toBeGreaterThan(intervals.good);
  });

  it("crosses a year boundary correctly", () => {
    const state = review({ ease: 2.5, intervalDays: 6, reps: 2, lapses: 0, dueDate: "2026-12-20" }, "good", "2026-12-20");
    expect(state.dueDate).toBe("2027-01-04");
  });

  it("formats intervals for the buttons", () => {
    expect(formatInterval(0)).toBe("Now");
    expect(formatInterval(1)).toBe("1 day");
    expect(formatInterval(45)).toBe("1.5 mo");
  });
});
