import { describe, expect, it } from "vitest";
import { canReloadQuietly, canUpdateOnNavigation, isOldVersionError, type Activity } from "@/lib/appUpdate";

const idle: Activity = { busy: false, typedHere: false, msSinceTyping: 1e9, msIdle: 1e9, hidden: false };

describe("updating by itself", () => {
  it("reloads only after real idleness, sooner in a background tab", () => {
    expect(canReloadQuietly(idle)).toBe(true);
    expect(canReloadQuietly({ ...idle, msIdle: 60_000 })).toBe(false);
    expect(canReloadQuietly({ ...idle, msIdle: 60_000, hidden: true })).toBe(true);
    expect(canReloadQuietly({ ...idle, msIdle: 5_000, hidden: true })).toBe(false);
  });
  it("never reloads over work, however long it's been", () => {
    expect(canReloadQuietly({ ...idle, busy: true })).toBe(false);
    expect(canReloadQuietly({ ...idle, typedHere: true, hidden: true })).toBe(false);
  });
  it("waits for autosave before updating on a link click", () => {
    expect(canUpdateOnNavigation(idle)).toBe(true);
    expect(canUpdateOnNavigation({ ...idle, typedHere: true, msSinceTyping: 1_000 })).toBe(false);
    expect(canUpdateOnNavigation({ ...idle, busy: true })).toBe(false);
  });
});

it("recognises a missing old file, and nothing else", () => {
  const chunk = Object.assign(new Error("Loading chunk 12 failed"), { name: "ChunkLoadError" });
  expect(isOldVersionError(chunk)).toBe(true);
  expect(isOldVersionError(new TypeError("Failed to fetch dynamically imported module: /x.js"))).toBe(true);
  for (const other of [new Error("Network error"), new TypeError("Failed to fetch"), undefined, "boom"]) expect(isOldVersionError(other)).toBe(false);
});
