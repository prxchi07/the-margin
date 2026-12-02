import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { branches, findBranch, suggestBranch } from "@/config/branches";
import { fieldOrder, fieldProfiles } from "@/config/fields";
import { idsOf, backdropOptions, paletteOptions } from "@/config/lookOptions";
import { noteTemplates } from "@/config/noteTemplates";
import { resolveLook } from "@/lib/look";
import { buildSceneData, sceneCaption, SAMPLE_SCENE } from "@/lib/sceneData";
import { sceneOptions } from "@/config/lookOptions";
import { createSubject } from "@/lib/subjects";
import { createTask, completeTask } from "@/lib/tasks";

const css = readFileSync("src/app/globals.css", "utf8");

describe("branches", () => {
  it("have unique ids and only use templates that exist", () => {
    expect(new Set(branches.map((b) => b.id)).size).toBe(branches.length);
    const known = noteTemplates.map((t) => t.id);
    for (const branch of branches) for (const id of branch.profile?.noteTemplates ?? []) expect(known).toContain(id);
  });

  it.each([
    ["B.Tech CSE (AIML)", "aiml"],
    ["B.Tech Computer Science", "cse"],
    ["B.E. Mechanical", "mechanical"],
    ["B.Sc Nursing", "nursing"],
    ["B.Com (Hons)", "accounting"],
    ["BBA LLB", "corporate-law"],
    ["BA LLB", "litigation"],
  ])("suggests a branch for %s", (course, id) => expect(suggestBranch(course)?.id).toBe(id));

  it("matches whole words only and may find nothing", () => {
    expect(suggestBranch("Physical Education")).toBeNull(); // contains "cat"
    expect(suggestBranch("")).toBeNull();
  });

  it("ignores a branch from another field", () => expect(findBranch("law", "aiml")).toBeNull());

  it("every branch and field resolves to a usable look", () => {
    for (const field of fieldOrder) {
      for (const branch of ["", ...branches.filter((b) => b.field === field).map((b) => b.id)]) {
        const look = resolveLook({ field, branch, theme: "light" });
        expect(look.skin.motifs.length).toBeGreaterThanOrEqual(5);
        expect(look.skin.words.blank).not.toBe("");
        expect(look.field.blocks.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("resolveLook", () => {
  it("layers field, then branch, then your choices", () => {
    expect(resolveLook({ field: "engineering", theme: "light" }).skin.scene).toBe("datacenter");
    expect(resolveLook({ field: "engineering", branch: "aiml", theme: "light" }).skin.scene).toBe("neural");
    const mine = resolveLook({ field: "engineering", branch: "aiml", theme: "light", look: { scene: "garden" } });
    expect(mine.skin.scene).toBe("garden");
    expect(mine.skin.palette).toBe("synapse"); // not chosen, so still the branch's
  });

  it("never changes the shared config", () => {
    resolveLook({ field: "law", theme: "light", look: { scene: "garden", widgets: [] } });
    expect(resolveLook({ field: "law", theme: "light" }).skin.scene).toBe("courtroom");
    expect(fieldProfiles.law.label).toBe("Law");
  });

  it("your timer beats the theme's, which beats the field's", () => {
    expect(resolveLook({ field: "medical", theme: "light" }).timer).toBe("ecg");
    expect(resolveLook({ field: "medical", theme: "forest" }).timer).toBe("tree");
    expect(resolveLook({ field: "medical", theme: "forest", look: { timer: "beaker" } }).timer).toBe("beaker");
  });

  it("survives old or broken saved values", () => {
    const look = resolveLook({ field: "wizardry", branch: "x", theme: "nope", look: { scene: "toString" as never, widgets: ["gone" as never, "kpis"] } });
    expect(look.skin.scene).toBe("desk");
    expect(look.skin.widgets).toEqual(["kpis"]);
  });
});

it("every palette and texture has its CSS", () => {
  for (const id of idsOf(paletteOptions)) expect(css).toContain(`[data-palette="${id}"]`);
  for (const id of idsOf(backdropOptions)) expect(css).toContain(`[data-backdrop="${id}"]`);
});

describe("scene data", () => {
  const today = "2026-12-02";
  const empty = { today, subjects: [], attendance: [], tasks: [], sessions: [], cardsDue: 0 };

  it("claims nothing for an empty account", () => {
    const data = buildSceneData(empty);
    expect(data).toMatchObject({ focus: 0, coverage: 0, pressure: 0, examDays: null, balance: 0 });
    for (const scene of idsOf(sceneOptions)) expect(sceneCaption(scene, data).join()).not.toMatch(/NaN|undefined|syllabus done|exam in/);
  });

  it("reads coverage, focus and exam pressure from your data", () => {
    const base = createSubject({ name: "DBMS", code: "", credits: null, faculty: "", minAttendance: null });
    const subject = {
      ...base,
      syllabus: { units: [{ id: "u", title: "U", topics: [{ id: "a", title: "A", done: true }, { id: "b", title: "B", done: false }] }] },
      examDates: [{ id: "e", label: "End-term", date: "2026-12-09" }],
    };
    const data = buildSceneData({ ...empty, subjects: [subject], sessions: [{ id: "s", dateKey: today, endedAt: "", minutes: 60, taskId: null, taskTitle: "", subject: "" }] });
    expect(data).toMatchObject({ coverage: 0.5, focus: 0.5, examDays: 7, pressure: 0.5, streak: 1 });
    expect(sceneCaption("clinic", data)).toContain("Heartbeat: exam in 7 days");
  });

  it("counts a task finished now as done on the local day", () => {
    const now = new Date();
    const local = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    const task = completeTask(createTask({ title: "x", priority: "low", dueDate: local, subject: "", repeat: "none" }), local);
    expect(buildSceneData({ ...empty, today: local, tasks: [task] })).toMatchObject({ tasksDone: 1, tasksLeft: 0 });
  });

  it("has a caption for every scene", () => {
    for (const scene of idsOf(sceneOptions)) expect(sceneCaption(scene, SAMPLE_SCENE).length).toBeGreaterThan(0);
  });
});
