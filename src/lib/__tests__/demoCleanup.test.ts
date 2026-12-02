import { describe, expect, it } from "vitest";
import { ENDED_GRACE_MS, isFinished, NEVER_SEEN_MS, SILENT_MS, type AccountFacts } from "@/lib/demoCleanup";

const now = 1_800_000_000_000;
const guest: AccountFacts = { providerCount: 0, lastUsedAt: now - 10 * NEVER_SEEN_MS };
const longGone = { lastSeenAt: now - 10 * SILENT_MS, endedAt: now - 9 * SILENT_MS };

describe("a real account is never finished, whatever else is true", () => {
  it.each([
    ["email", { ...guest, email: "a@example.com" }],
    ["phone", { ...guest, phoneNumber: "+910000000000" }],
    ["linked Google", { ...guest, providerCount: 1 }],
  ])("%s", (_, account) => {
    expect(isFinished(account, longGone, now)).toBe(false);
    expect(isFinished(account, null, now)).toBe(false);
  });
});

describe("a demo", () => {
  it("is kept while open, even in a quiet background tab", () => {
    expect(isFinished(guest, { lastSeenAt: now - 60_000, endedAt: null }, now)).toBe(false);
    expect(isFinished(guest, { lastSeenAt: now - SILENT_MS + 1000, endedAt: null }, now)).toBe(false);
  });
  it("survives a reload: goodbye, then hello again", () => {
    expect(isFinished(guest, { lastSeenAt: now - ENDED_GRACE_MS, endedAt: now - ENDED_GRACE_MS - 5000 }, now)).toBe(false);
    expect(isFinished(guest, { lastSeenAt: now - 5000, endedAt: now - 1000 }, now)).toBe(false); // just closed
  });
  it("is finished 10 minutes after closing, or after 2 silent hours", () => {
    expect(isFinished(guest, { lastSeenAt: now - ENDED_GRACE_MS - 9000, endedAt: now - ENDED_GRACE_MS - 1 }, now)).toBe(true);
    expect(isFinished(guest, { lastSeenAt: now - SILENT_MS - 1, endedAt: null }, now)).toBe(true);
  });
  it("that never reported in gets a full day, and unknown dates mean keep", () => {
    expect(isFinished({ ...guest, lastUsedAt: now - NEVER_SEEN_MS + 1 }, null, now)).toBe(false);
    expect(isFinished({ ...guest, lastUsedAt: now - NEVER_SEEN_MS - 1 }, null, now)).toBe(true);
    expect(isFinished({ ...guest, lastUsedAt: null }, null, now)).toBe(false);
  });
});
