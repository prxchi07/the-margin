import type { LucideIcon } from "lucide-react";
import {
  Activity, Atom, Banknote, Bone, BookOpen, Briefcase, Brush, Bug, Calculator, Camera, ChartLine, ChartPie, Code, Coins, Cpu,
  Database, Dna, Drama, Feather, FileText, FlaskConical, Gavel, GitBranch, HeartPulse, Landmark, Lightbulb, Magnet, Microscope,
  Music, Notebook, Orbit, Palette, Pencil, Pill, Presentation, Receipt, Scale, ScrollText, Server, Sparkles, Stethoscope, Syringe,
  Target, Telescope, Terminal, TestTube, TrendingUp, Users,
} from "lucide-react";
import type { FieldId } from "@/config/fields";

/*
  FIELD SKINS — what makes the app LOOK like your field.

  The field profile (fields.ts) decides which tools you get; the skin decides
  the visuals: a 3D scene on the front page, a background texture, a set of
  field objects (icons used around the app), signature widgets, the focus
  timer, and a few words.

  Everything here is a choice from shared building blocks: any field can use
  any scene, backdrop, widget or timer. A new field = one more entry below,
  no component changes (the same config-driven idea as fields.ts).
  The colours live in globals.css as --field-1…3 under [data-field="…"],
  so they follow light and dark themes.
*/

export type SceneId = "datacenter" | "clinic" | "courtroom" | "market" | "boardroom" | "laboratory" | "studio" | "desk";
export type BackdropId = "circuit" | "ecg-grid" | "parchment" | "ledger" | "planning-grid" | "graph-paper" | "watercolor" | "dots";
export type WidgetId = "heatmap" | "vitals" | "docket" | "ticker" | "kpis" | "elements" | "bookshelf" | "doneLog";
export type TimerSkin = "ring" | "tree" | "xp" | "terminal" | "ecg" | "hourglass" | "chart" | "slides" | "beaker" | "canvas";

export type FieldSkin = {
  scene: SceneId; // the WebGL scene on the front page
  backdrop: BackdropId; // the faint texture behind every page
  motifs: LucideIcon[]; // field objects shown around the app (masthead, dividers, empty states)
  widgets: WidgetId[]; // signature widgets on the front page, in order
  timer: TimerSkin; // the focus timer's picture (a theme can override it)
  practiceLevels: string[]; // difficulty/kind labels for practice logs ([] = none)
  words: {
    heroKicker: string; // small capitals above the lead story
    heatmap: string; // what the activity graph is called
    doneLog: string; // title of the "recently finished" list
    doneStyle: "git" | "ledger" | "chart" | "plain"; // how that list is written
    cardsDue: string; // "{n} cards due", in the field's language ({n} = number)
    focus: string; // the focus timer's start button
  };
};

export const fieldSkins: Record<FieldId, FieldSkin> = {
  engineering: {
    scene: "datacenter",
    backdrop: "circuit",
    motifs: [Cpu, Server, GitBranch, Terminal, Code, Bug, Database],
    widgets: ["heatmap", "doneLog", "ticker"],
    timer: "terminal",
    practiceLevels: ["Easy", "Medium", "Hard"],
    words: { heroKicker: "git log --today", heatmap: "Contributions", doneLog: "Recent commits", doneStyle: "git", cardsDue: "{n} cards in the queue", focus: "Run focus" },
  },
  medical: {
    scene: "clinic",
    backdrop: "ecg-grid",
    motifs: [Stethoscope, HeartPulse, Pill, Syringe, Microscope, Dna, Bone, Activity],
    widgets: ["vitals", "heatmap", "doneLog"],
    timer: "ecg",
    practiceLevels: ["Recall", "Clinical", "Image-based"],
    words: { heroKicker: "Ward round · today", heatmap: "Shifts on the ward", doneLog: "Discharged today", doneStyle: "plain", cardsDue: "{n} cards in triage", focus: "Start the shift" },
  },
  law: {
    scene: "courtroom",
    backdrop: "parchment",
    motifs: [Scale, Gavel, Landmark, ScrollText, BookOpen, FileText],
    widgets: ["docket", "vitals", "heatmap"],
    timer: "hourglass",
    practiceLevels: ["Problem question", "Essay", "Moot"],
    words: { heroKicker: "Today's docket", heatmap: "Hours in chambers", doneLog: "Matters closed", doneStyle: "plain", cardsDue: "{n} authorities to recall", focus: "Begin session" },
  },
  commerce: {
    scene: "market",
    backdrop: "ledger",
    motifs: [Calculator, TrendingUp, Coins, ChartPie, Receipt, Banknote],
    widgets: ["ticker", "kpis", "doneLog"],
    timer: "chart",
    practiceLevels: ["Theory", "Numerical", "Case"],
    words: { heroKicker: "Market open · today", heatmap: "Trading days", doneLog: "Settled", doneStyle: "ledger", cardsDue: "{n} cards to settle", focus: "Open the books" },
  },
  management: {
    scene: "boardroom",
    backdrop: "planning-grid",
    motifs: [Briefcase, Presentation, Target, Users, ChartLine, Lightbulb],
    widgets: ["kpis", "docket", "doneLog"],
    timer: "slides",
    practiceLevels: ["Case study", "Presentation", "Group task"],
    words: { heroKicker: "Today's agenda", heatmap: "Working days", doneLog: "Shipped", doneStyle: "chart", cardsDue: "{n} cards on the agenda", focus: "Start the sprint" },
  },
  sciences: {
    scene: "laboratory",
    backdrop: "graph-paper",
    motifs: [Atom, FlaskConical, Telescope, Magnet, Orbit, TestTube, Microscope],
    widgets: ["elements", "heatmap", "doneLog"],
    timer: "beaker",
    practiceLevels: ["Derivation", "Numerical", "Lab"],
    words: { heroKicker: "Lab notebook · today", heatmap: "Lab days", doneLog: "Experiments done", doneStyle: "plain", cardsDue: "{n} cards to observe", focus: "Start the run" },
  },
  arts: {
    scene: "studio",
    backdrop: "watercolor",
    motifs: [Palette, Brush, Feather, Music, Drama, Camera, BookOpen],
    widgets: ["bookshelf", "heatmap", "doneLog"],
    timer: "canvas",
    practiceLevels: ["Reading", "Writing", "Critique"],
    words: { heroKicker: "Studio notes · today", heatmap: "Days in the studio", doneLog: "Finished pieces", doneStyle: "plain", cardsDue: "{n} cards to revisit", focus: "Begin a piece" },
  },
  other: {
    scene: "desk",
    backdrop: "dots",
    motifs: [Notebook, Pencil, Lightbulb, Sparkles, BookOpen],
    widgets: ["heatmap", "kpis", "doneLog"],
    timer: "ring",
    practiceLevels: [],
    words: { heroKicker: "Today", heatmap: "Study days", doneLog: "Done lately", doneStyle: "plain", cardsDue: "{n} cards due", focus: "Start" },
  },
};

/** The skin for a saved field value (unknown values get the general one). */
export function skinFor(field: string): FieldSkin {
  return fieldSkins[field as FieldId] ?? fieldSkins.other;
}

/** "{n} cards in triage" with the number filled in. */
export function fieldWords(text: string, n: number): string {
  return text.replace("{n}", String(n));
}
