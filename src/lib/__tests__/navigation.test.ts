import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { branches } from "@/config/branches";
import { fieldOrder, fieldProfiles } from "@/config/fields";
import { allNavItemsFor, isUnder, sectionsFor } from "@/config/navigation";
import { startersFor } from "@/config/pageStarters";
import { columnTotals } from "@/lib/pages";

describe("menu", () => {
  it("stays at 5 sections for every field and branch", () => {
    for (const id of fieldOrder) {
      const all = [fieldProfiles[id].blocks, ...branches.filter((b) => b.field === id).flatMap((b) => (b.profile?.blocks ? [b.profile.blocks] : []))];
      for (const blocks of all) expect(sectionsFor(blocks, "Projects").filter((s) => s.inMenu)).toHaveLength(5);
    }
  });
  it("every page exists, appears once, and none is unreachable", () => {
    for (const id of fieldOrder) {
      const hrefs = allNavItemsFor(fieldProfiles[id].blocks, "Board").map((item) => item.href);
      expect(new Set(hrefs).size).toBe(hrefs.length);
      expect(hrefs.length).toBe(allNavItemsFor([], "Board").length); // the same pages whatever the field
      for (const href of hrefs) expect(existsSync(`src/app${href === "/" ? "" : href}/page.tsx`)).toBe(true);
    }
  });
  it("uses the field's word for the board and the theme's names", () => {
    const tabs = sectionsFor(["board"], "Moots", { "/tasks": "Quests" }).find((s) => s.id === "plan")?.tabs.map((t) => t.label);
    expect(tabs).toEqual(["Quests", "Calendar", "Moots"]);
  });
  it("knows which section an address is in", () => {
    expect(isUnder("/subjects/abc", "/subjects")).toBe(true);
    expect(isUnder("/subjects-old", "/subjects")).toBe(false);
    expect(isUnder("/tasks", "/")).toBe(false);
  });
});

it("the log starter is named after the field and adds up its hours", () => {
  const log = startersFor([], ["Clinical posting"])[0];
  expect(log.id).toBe("Clinical posting log");
  expect(log.blocks()[0].total).toBe(true);
  expect(columnTotals([{ cells: ["Date", "Hours"] }, { cells: ["2 Dec", "4.1"] }, { cells: ["3 Dec", "2.2"] }, { cells: ["", ""] }])).toEqual([null, 6.3]);
  expect(columnTotals([{ cells: ["Hours"] }, { cells: ["two"] }])).toEqual([null]);
});
