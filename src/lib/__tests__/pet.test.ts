import { describe, expect, it } from "vitest";
import { coatFor, petAccessories, petSpecies, petTricks, speciesFor } from "@/config/pets";
import { BOND_PER_DAY, DEFAULT_PET, TREATS_PER_DAY, actionSeconds, careChanges, knownTricks, petLines, petStage, poseFor, restingAction, type Pet, type PetAction } from "@/lib/pet";

const today = "2026-12-02";
const after = (pet: Pet, kinds: Parameters<typeof careChanges>[1][], day = today) => kinds.reduce((p, kind) => ({ ...p, ...(careChanges(p, kind, day) ?? {}) }), pet);

describe("care", () => {
  it("feeding spends a treat and needs one", () => {
    expect(careChanges(DEFAULT_PET, "feed", today)).toMatchObject({ treats: 2, bond: 2 });
    expect(careChanges({ ...DEFAULT_PET, treats: 0 }, "feed", today)).toBeNull();
  });
  it("finishing things earns treats, up to a daily limit that resets", () => {
    const busy = after(DEFAULT_PET, Array(30).fill("finished"));
    expect(busy.treats).toBe(DEFAULT_PET.treats + TREATS_PER_DAY);
    expect(busy.bond).toBe(BOND_PER_DAY);
    expect(after(busy, ["finished"], "2026-12-03").treats).toBe(busy.treats + 1);
  });
  it("bond never goes down, even after a long break", () => {
    const pet = after(DEFAULT_PET, ["pet", "play"]);
    expect(after(pet, ["pet"], "2027-06-01").bond).toBeGreaterThan(pet.bond);
  });
  it("grows and learns tricks", () => {
    expect(petStage(0).size).toBeLessThan(petStage(500).size);
    expect(petStage(500).next).toBeNull();
    expect(knownTricks(0).map((t) => t.id)).toEqual(["wave"]);
    expect(knownTricks(1000)).toHaveLength(petTricks.length);
  });
});

it("rests sensibly: studies with you, sleeps at night", () => {
  expect(restingAction({ focusing: true, hour: 2, quietMinutes: 99 })).toBe("study");
  expect(restingAction({ focusing: false, hour: 2, quietMinutes: 0 })).toBe("sleep");
  expect(restingAction({ focusing: false, hour: 15, quietMinutes: 0 })).toBe("idle");
});

it("every pose is made of real numbers, and timed actions end near where they began", () => {
  for (const action of Object.keys(actionSeconds) as PetAction[]) {
    const length = Number.isFinite(actionSeconds[action]) ? actionSeconds[action] : 5;
    for (let t = 0; t <= length; t += 0.1) {
      for (const value of Object.values(poseFor(action, t, t + 3, { x: 1, y: -1 }))) if (typeof value === "number") expect(Number.isFinite(value)).toBe(true);
    }
    const end = poseFor(action, length, 3, { x: 0, y: 0 });
    expect(Math.abs(Math.sin(end.spin / 2)) + Math.abs(Math.sin(end.tumble / 2))).toBeLessThan(0.01); // full turns only
  }
});

it("species are complete and unknown saved values fall back", () => {
  for (const s of petSpecies) expect(s.coats.length).toBeGreaterThan(1);
  expect(speciesFor("dragon")).toBe(petSpecies[0]);
  expect(coatFor(petSpecies[1], "gone")).toBe(petSpecies[1].coats[0]);
  expect(Object.keys(petAccessories)).toContain("none");
});

it("only says true things, and never guilt", () => {
  const quiet = petLines("Mochi", { tasksLeft: 0, tasksDone: 0, cardsDue: 0, streak: 0, examDays: null, hour: 12 });
  expect(quiet).toEqual(["Mochi is happy you're here."]);
  expect(petLines("", { tasksLeft: 2, tasksDone: 1, cardsDue: 1, streak: 3, examDays: 0, hour: 1 }).join(" ")).not.toMatch(/hungry|sad|missed|lonely|undefined|NaN/i);
});
