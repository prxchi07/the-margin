import { describe, expect, it } from "vitest";
import { parseQuickAdd } from "@/lib/quickAdd";

const TODAY = "2026-12-01"; // a Tuesday

describe("parseQuickAdd", () => {
  it("reads a weekday and priority at the end", () => {
    expect(parseQuickAdd("Maths quiz friday high", TODAY)).toEqual({ title: "Maths quiz", dueDate: "2026-12-04", priority: "high" });
  });

  it("works in either order and drops 'on' / 'by'", () => {
    expect(parseQuickAdd("Submit report high by tomorrow", TODAY)).toEqual({ title: "Submit report", dueDate: "2026-12-02", priority: "high" });
    expect(parseQuickAdd("Lab viva on 15/12", TODAY)).toEqual({ title: "Lab viva", dueDate: "2026-12-15", priority: null });
  });

  it("means NEXT week's day when you name today's weekday", () => {
    expect(parseQuickAdd("Gym tuesday", TODAY).dueDate).toBe("2026-12-08");
  });

  it("understands 'in N days' and 'next week'", () => {
    expect(parseQuickAdd("Read chapter 4 in 3 days", TODAY).dueDate).toBe("2026-12-04");
    expect(parseQuickAdd("Project demo next week", TODAY).dueDate).toBe("2026-12-08");
  });

  it("rolls a passed date into next year and rejects impossible dates", () => {
    expect(parseQuickAdd("Results 10/01", TODAY).dueDate).toBe("2027-01-10");
    expect(parseQuickAdd("Party 31/02", TODAY)).toEqual({ title: "Party 31/02", dueDate: null, priority: null });
  });

  it("leaves words in the middle alone", () => {
    expect(parseQuickAdd("Low level design notes", TODAY)).toEqual({ title: "Low level design notes", dueDate: null, priority: null });
    expect(parseQuickAdd("Friday", TODAY)).toEqual({ title: "Friday", dueDate: null, priority: null }); // never empties the title
  });
});
