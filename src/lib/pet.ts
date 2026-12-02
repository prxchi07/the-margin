import { petTricks, type AccessoryId } from "@/config/pets";

/*
  The pet's rules and movements, without any 3D (so they can be tested).
  It can only gain: no hunger, no sadness, nothing lost by taking a break.
*/

export type Pet = {
  adopted: boolean;
  name: string;
  species: string;
  coat: string;
  accessory: AccessoryId;
  corner: boolean; // sits in the corner of every page
  bond: number; // grows with care and finished work, never goes down
  treats: number; // earned by finishing things
  day: string; // the day the two counters below belong to
  bondToday: number;
  treatsToday: number;
  adoptedOn: string;
};

export const DEFAULT_PET: Pet = {
  adopted: false, name: "", species: "cat", coat: "", accessory: "none", corner: true, bond: 0, treats: 3, day: "", bondToday: 0, treatsToday: 0, adoptedOn: "",
};

// Daily limits: so ticking a task on and off all day isn't a strategy
export const BOND_PER_DAY = 20;
export const TREATS_PER_DAY = 10;

export type CareKind = "pet" | "feed" | "play" | "finished";

/** What changes on the saved pet after some care. null = not possible (no treats left). */
export function careChanges(pet: Pet, kind: CareKind, today: string): Partial<Pet> | null {
  const sameDay = pet.day === today;
  const bondToday = sameDay ? pet.bondToday : 0;
  const treatsToday = sameDay ? pet.treatsToday : 0;
  if (kind === "feed" && pet.treats < 1) return null;
  const gain = Math.min(kind === "feed" ? 2 : 1, BOND_PER_DAY - bondToday);
  const earned = kind === "finished" && treatsToday < TREATS_PER_DAY ? 1 : 0;
  return {
    day: today,
    bond: pet.bond + gain,
    bondToday: bondToday + gain,
    treats: pet.treats + earned - (kind === "feed" ? 1 : 0),
    treatsToday: treatsToday + earned,
  };
}

const STAGES = [
  { from: 0, name: "Little one", size: 0.8 },
  { from: 30, name: "Youngster", size: 0.9 },
  { from: 100, name: "All grown up", size: 1 },
];
export function petStage(bond: number) {
  const index = STAGES.findLastIndex((stage) => bond >= stage.from);
  return { ...STAGES[index], next: STAGES[index + 1]?.from ?? null };
}
export function knownTricks(bond: number) {
  return petTricks.filter((trick) => bond >= trick.bond);
}

// ---------- what it's doing ----------

export type PetAction = "idle" | "happy" | "boop" | "giggle" | "eat" | "play" | "sleep" | "study" | "cheer" | (typeof petTricks)[number]["id"];

/** How long each action lasts (seconds). Infinity = until something else happens. */
export const actionSeconds: Record<PetAction, number> = {
  idle: Infinity, happy: 2.4, boop: 1.2, giggle: 1.6, eat: 3, play: 4.2, sleep: Infinity, study: Infinity, cheer: 2.2, wave: 2, spin: 1.2, dance: 3.6, flip: 1.4,
};

export const isNight = (hour: number) => hour >= 23 || hour < 6;

/** What it does when nobody is interacting with it. */
export function restingAction({ focusing, hour, quietMinutes }: { focusing: boolean; hour: number; quietMinutes: number }): PetAction {
  if (focusing) return "study";
  if (isNight(hour) || quietMinutes >= 4) return "sleep";
  return "idle";
}

// ---------- how it moves ----------

/** Where every joint should be. Angles in radians; 0 = sitting still, looking ahead. */
export type Pose = {
  y: number; spin: number; tumble: number; lean: number; squash: number;
  headX: number; headY: number; headZ: number; headDown: number;
  eyes: number; // 1 open … 0 closed
  smile: boolean; // closed, happy eyes
  mouth: number; // 0 closed … 1 open
  pawL: number; pawR: number; out: number; // out = right arm lifted sideways
  tail: number; // tail = how fast it wags
  ears: number;
};

const REST: Pose = { y: 0, spin: 0, tumble: 0, lean: 0, squash: 1, headX: 0, headY: 0, headZ: 0, headDown: 0, eyes: 1, smile: false, mouth: 0, pawL: 0, pawR: 0, out: 0, tail: 1, ears: 0 };
const { sin, abs, max, min, PI } = Math;
/** 0 → 1 → 0 over the action: a smooth hop. */
const arc = (t: number, length: number) => (t < 0 || t > length ? 0 : sin((t / length) * PI));
/** 0 → 1, slow at both ends. */
const ease = (x: number) => { const c = max(0, min(1, x)); return c * c * (3 - 2 * c); };

/** `t` = seconds since the action began, `clock` = seconds since the app opened, `look` = cursor (-1…1). */
export function poseFor(action: PetAction, t: number, clock: number, look: { x: number; y: number }): Pose {
  const breath = sin(clock * 2.2) * 0.012;
  const blink = clock % 4.3 < 0.13 || clock % 11 > 10.85 ? 0.05 : 1;
  const base: Pose = {
    ...REST,
    squash: 1 + breath,
    headY: look.x * 0.55,
    headX: -look.y * 0.3,
    eyes: blink,
    ears: clock % 6.1 < 0.25 ? 0.35 : 0, // a little twitch now and then
  };
  switch (action) {
    case "idle": return { ...base, headZ: sin(clock * 0.7) * 0.05 };
    case "happy": return { ...base, smile: true, headZ: sin(t * 5) * 0.16, headX: -0.12, lean: sin(t * 5) * 0.05, tail: 4, mouth: 0.25 };
    case "boop": return { ...base, headY: 0, headX: t < 0.35 ? -0.25 : arc(t - 0.5, 0.5) * 0.5, eyes: t < 0.3 ? 1 : 0.05, mouth: arc(t - 0.55, 0.4), squash: 1 - arc(t - 0.5, 0.4) * 0.08 };
    case "giggle": return { ...base, smile: true, mouth: 0.6, lean: sin(t * 14) * 0.07, squash: 1 + sin(t * 18) * 0.03, pawL: 0.8, pawR: 0.8, tail: 4 };
    case "eat": return { ...base, headY: 0, headDown: 0.28 * ease(t * 2) * (t > 2.4 ? ease((3 - t) * 2) : 1), headX: 0.45 * ease(t * 2) * (t > 2.4 ? ease((3 - t) * 2) : 1), mouth: t < 2.4 ? abs(sin(t * 9)) * 0.7 : 0.2, smile: t > 2.2, tail: 3 };
    case "play": {
      const swing = t % 1.4; // one throw and catch
      return { ...base, headY: 0.12 + 0.4 * (swing < 0.45 ? 1 - swing / 0.45 : (swing - 0.45) / 0.95), /* eyes on the ball */ headX: -0.15, y: arc(swing - 0.45, 0.5) * 0.35, pawR: arc(swing - 0.35, 0.6) * 1.9, pawL: arc(swing - 0.45, 0.5) * 0.7, mouth: 0.35, tail: 4 };
    }
    case "sleep": return { ...base, headY: 0.15, headX: 0.35, headZ: 0.28, headDown: 0.3, eyes: 0.04, squash: 0.86 + sin(clock * 1.3) * 0.03, tail: 0.25, ears: 0.15, lean: 0.06 };
    case "study": return { ...base, headX: 0.32 + sin(clock * 0.9) * 0.03, headY: sin(clock * 0.55) * 0.16, headDown: 0.06, tail: 0.6, pawR: clock % 7 < 0.7 ? 0.5 : 0.12, pawL: 0.12 };
    case "cheer": return { ...base, y: abs(sin(t * 5.2)) * 0.45, pawL: 2.4, pawR: 2.4, smile: true, mouth: 0.8, tail: 5, headZ: sin(t * 8) * 0.1 };
    case "wave": return { ...base, pawR: 0.5, out: 2.1 + sin(t * 11) * 0.35, headZ: 0.14, mouth: 0.3, tail: 3 };
    case "spin": return { ...base, y: arc(t, 1) * 0.3, spin: ease(t / 1) * PI * 2, smile: true, pawL: 1, pawR: 1, tail: 4 };
    case "dance": return { ...base, smile: true, lean: sin(t * 6) * 0.18, headZ: -sin(t * 6) * 0.2, y: abs(sin(t * 6)) * 0.14, pawL: 1.2 + sin(t * 6), pawR: 1.2 - sin(t * 6), tail: 5, squash: 1 + sin(t * 12) * 0.04 };
    case "flip": return { ...base, y: arc(t, 1.1) * 1.1, tumble: -ease(t / 1.05) * PI * 2, pawL: 1.4, pawR: 1.4, mouth: 0.4, squash: t > 1.05 ? 1 - arc(t - 1.05, 0.3) * 0.15 : 1 };
  }
}

// ---------- what it says ----------

export type PetNews = { tasksLeft: number; tasksDone: number; cardsDue: number; streak: number; examDays: number | null; hour: number };

/** Short, kind lines made from what's really true today. The first is the most useful. */
export function petLines(name: string, news: PetNews): string[] {
  const lines: string[] = [];
  if (news.examDays !== null && news.examDays <= 7) lines.push(news.examDays === 0 ? "Exam day. You've got this." : `Exam in ${news.examDays} ${news.examDays === 1 ? "day" : "days"}. One topic together?`);
  if (news.tasksDone > 0) lines.push(`${news.tasksDone} done today. I saw that!`);
  if (news.cardsDue > 0) lines.push(`${news.cardsDue} ${news.cardsDue === 1 ? "card" : "cards"} when you feel like it.`);
  if (news.tasksLeft > 0) lines.push(`${news.tasksLeft} on today's list. Smallest one first?`);
  if (news.streak > 1) lines.push(`${news.streak} days in a row with me!`);
  if (isNight(news.hour)) lines.push("It's late. Sleep is studying too.");
  lines.push(`${name || "I"} ${name ? "is" : "am"} happy you're here.`);
  return lines;
}
