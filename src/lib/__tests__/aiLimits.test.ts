import { expect, it } from "vitest";
import { limitFrom, requestsLeft } from "@/lib/aiLimits";

const limits = { user: 30, guest: 3, allGuests: 60 };

it("gives signed-in people their own limit, whatever guests do", () => {
  expect(requestsLeft(false, 5, 9999, limits)).toBe(25);
  expect(requestsLeft(false, 31, 0, limits)).toBe(0);
});
it("limits each guest, and all guests together", () => {
  expect(requestsLeft(true, 0, 0, limits)).toBe(3);
  expect(requestsLeft(true, 3, 0, limits)).toBe(0);
  expect(requestsLeft(true, 0, 59, limits)).toBe(1); // a brand-new guest, but the shared total is nearly gone
  expect(requestsLeft(true, 0, 60, limits)).toBe(0);
});
it("a broken setting never means unlimited", () => {
  for (const bad of ["abc", "-1", "Infinity", "1.5", ""]) expect(limitFrom(bad, 30)).toBe(30);
  expect(limitFrom("0", 30)).toBe(0);
  expect(limitFrom("10", 30)).toBe(10);
});
