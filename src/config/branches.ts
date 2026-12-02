import {
  Atom, Banknote, Bone, Brain, Building2, Calculator, Camera, ChartLine, CircuitBoard, Code, Cog, Cpu, Dna, Drama, Factory, Feather, Flower2,
  Gavel, Globe, GraduationCap, Hammer, HandHeart, HardHat, Landmark, Leaf, Magnet, Megaphone, Microscope, Music, Orbit, Palette, Pi, Pill, Plug,
  Radio, Receipt, Rocket, Ruler, Scale, ScrollText, Shapes, Sigma, Sprout, Stethoscope, Syringe, Target, Telescope, TestTube, TrendingUp, Users,
  Wrench, Zap, Activity, HeartPulse, FlaskConical, Briefcase, Workflow, Network,
} from "lucide-react";
import type { FieldId, FieldProfile } from "@/config/fields";
import type { FieldSkin } from "@/config/fieldSkins";

/*
  BRANCHES — the specialisation inside a field (CSE inside Engineering, Nursing
  inside Medical…). A branch only lists what is DIFFERENT from its field;
  everything it leaves out comes from the field (like a subclass that
  overrides a few methods of its parent class).

  `match` = words that suggest this branch when they appear in the course name.
  Adding a branch = one more entry in this list.
*/

export type Branch = {
  id: string;
  field: FieldId;
  label: string;
  match: string[];
  // Partial<…> = any subset of those properties
  profile?: Partial<Omit<FieldProfile, "id" | "label">>;
  skin?: Partial<Omit<FieldSkin, "words">> & { words?: Partial<FieldSkin["words"]> };
};

export const branches: Branch[] = [
  // ---------- engineering ----------
  {
    id: "cse", field: "engineering", label: "Computer science / IT", match: ["cse", "computer science", "information technology", "software", "bca", "mca"],
    profile: { practiceKinds: ["Coding problems", "Mock tests"], studyTip: "Explain each program out loud, line by line, before you submit it." },
  },
  {
    id: "aiml", field: "engineering", label: "AI, ML and data", match: ["aiml", "ai ml", "artificial intelligence", "machine learning", "data science"],
    profile: { practiceKinds: ["Coding problems", "Notebook experiments", "Maths problems"], logKinds: ["Model run", "Lab session"], aiStyle: "Explain with intuition first, then the maths, then short Python.", studyTip: "For each model, know three things: what it assumes, what it minimises, and when it fails." },
    skin: { scene: "neural", palette: "synapse", motifs: [Brain, Network, Workflow, Code, Sigma, Cpu], words: { heroKicker: "Training log · today", heatmap: "Training days", cardsDue: "{n} cards in the batch", focus: "Run an epoch", blank: "No data yet. Every model starts untrained." } },
  },
  {
    id: "ece", field: "engineering", label: "Electronics and electrical", match: ["ece", "eee", "electronics", "electrical", "instrumentation", "vlsi"],
    profile: { practiceKinds: ["Circuit problems", "Numericals"], aiStyle: "Explain with the circuit described in words and a worked numerical." },
    skin: { scene: "chip", palette: "volt", motifs: [CircuitBoard, Zap, Radio, Plug, Cpu, Magnet], practiceLevels: ["Concept", "Numerical", "Design"], timer: "xp", words: { heroKicker: "Signal check · today", heatmap: "Days powered on", doneLog: "Circuits closed", doneStyle: "plain", cardsDue: "{n} cards on the bus", focus: "Power on", blank: "Open circuit. Connect the first piece." } },
  },
  {
    id: "mechanical", field: "engineering", label: "Mechanical and production", match: ["mechanical", "production", "automobile", "mechatronics", "aerospace", "industrial"],
    profile: { practiceKinds: ["Numericals", "Design problems"], logKinds: ["Workshop", "Lab session", "Industrial visit"], aiStyle: "Explain with the physical mechanism, then a worked numerical with units." },
    skin: { scene: "gears", palette: "forge", backdrop: "planning-grid", motifs: [Cog, Wrench, Factory, Rocket, Hammer, Ruler], practiceLevels: ["Theory", "Numerical", "Design"], timer: "hourglass", words: { heroKicker: "Shop floor · today", heatmap: "Days on the floor", doneLog: "Off the line", doneStyle: "plain", cardsDue: "{n} cards on the bench", focus: "Start the engine", blank: "Machine idle. Make the first part." } },
  },
  {
    id: "civil", field: "engineering", label: "Civil and architecture", match: ["civil", "architecture", "b arch", "structural", "planning"],
    profile: { trackerLabel: "Sites", practiceKinds: ["Numericals", "Design sheets"], logKinds: ["Site visit", "Survey camp", "Lab session"] },
    skin: { scene: "skyline", palette: "blueprint", backdrop: "planning-grid", motifs: [Building2, HardHat, Ruler, Landmark, Shapes, Hammer], widgets: ["kpis", "heatmap", "doneLog"], practiceLevels: ["Theory", "Numerical", "Drawing"], timer: "chart", words: { heroKicker: "Site report · today", heatmap: "Days on site", doneLog: "Floors completed", doneStyle: "plain", cardsDue: "{n} cards on the drawing board", focus: "Break ground", blank: "Empty plot. Lay the first stone." } },
  },
  {
    id: "chemical", field: "engineering", label: "Chemical and biotech", match: ["chemical", "biotech", "biotechnology", "petroleum", "food technology"],
    profile: { practiceKinds: ["Numericals", "Process problems"], logKinds: ["Lab session", "Plant visit"] },
    skin: { scene: "laboratory", palette: "garden", backdrop: "graph-paper", motifs: [FlaskConical, TestTube, Dna, Factory, Microscope, Atom], timer: "beaker", practiceLevels: ["Theory", "Numerical", "Process"], words: { heroKicker: "Plant status · today", heatmap: "Plant days", doneLog: "Batches finished", doneStyle: "plain", cardsDue: "{n} cards in the reactor", focus: "Start the batch", blank: "Reactor empty. Add the first reagent." } },
  },
  // ---------- medical ----------
  { id: "mbbs", field: "medical", label: "Medicine (MBBS)", match: ["mbbs", "medicine", "bams", "bhms"] },
  {
    id: "nursing", field: "medical", label: "Nursing", match: ["nursing"],
    profile: { logKinds: ["Ward duty", "Procedure done", "Community posting"], practiceKinds: ["MCQs", "Care plans"], aiStyle: "Explain with nursing priorities and the reason behind each step." },
    skin: { palette: "mint", motifs: [HandHeart, HeartPulse, Syringe, Activity, Pill, Stethoscope], words: { heroKicker: "Handover · today", doneLog: "Care given", cardsDue: "{n} cards on the chart", focus: "Start the round", blank: "Chart is blank. Write the first entry." } },
  },
  {
    id: "dental", field: "medical", label: "Dentistry", match: ["dental", "bds", "dentistry"],
    profile: { logKinds: ["Clinic session", "Procedure done", "Lab work"] },
    skin: { palette: "mint", backdrop: "graph-paper", timer: "ring", motifs: [Bone, Stethoscope, Syringe, Microscope, Shapes, Activity], words: { heroKicker: "Clinic list · today", heatmap: "Chair days", doneLog: "Procedures done", cardsDue: "{n} cards in the waiting room", focus: "Seat the patient", blank: "No appointments. Book the first." } },
  },
  {
    id: "pharmacy", field: "medical", label: "Pharmacy", match: ["pharmacy", "pharm", "pharmd"],
    profile: { noteTemplates: ["Drug card", "Lab record"], logKinds: ["Lab session", "Dispensing", "Industrial visit"] },
    skin: { scene: "laboratory", palette: "garden", timer: "beaker", motifs: [Pill, FlaskConical, Leaf, TestTube, Microscope, Syringe], words: { heroKicker: "Dispensary · today", heatmap: "Dispensing days", doneLog: "Dispensed", cardsDue: "{n} cards on the shelf", focus: "Start the dose", blank: "Shelf empty. Stock the first item." } },
  },
  {
    id: "physio", field: "medical", label: "Physiotherapy and allied health", match: ["physiotherapy", "physio", "bpt", "allied health", "radiology", "optometry"],
    profile: { logKinds: ["Clinical session", "Patient exercise plan", "Field visit"] },
    skin: { palette: "volt", motifs: [Activity, Bone, HeartPulse, HandHeart, Stethoscope, Brain], words: { heroKicker: "Clinic floor · today", heatmap: "Active days", doneLog: "Sessions done", cardsDue: "{n} reps of cards", focus: "Begin the set", blank: "Rest position. Start the first rep." } },
  },
  // ---------- commerce ----------
  {
    id: "accounting", field: "commerce", label: "Accounting, CA and tax", match: ["accounting", "chartered accountancy", "b com", "bcom", "taxation", "acca", "cma"],
    skin: { palette: "ledger", motifs: [Calculator, Receipt, ScrollText, Banknote, Scale, Landmark], widgets: ["kpis", "docket", "doneLog"], words: { heroKicker: "Day book · today", heatmap: "Posting days", doneLog: "Reconciled", blank: "Opening balance: nil. Post the first entry." } },
  },
  {
    id: "economics", field: "commerce", label: "Economics", match: ["economics", "econometrics"],
    profile: { blocks: ["notes", "practice", "readings"], practiceKinds: ["Problem sets", "Data exercises"], aiStyle: "Explain with the model, the graph described in words, and a real example." },
    skin: { palette: "blueprint", backdrop: "graph-paper", motifs: [ChartLine, Globe, TrendingUp, Sigma, Landmark, Banknote], words: { heroKicker: "Indicators · today", heatmap: "Active quarters", doneLog: "Growth", doneStyle: "chart", cardsDue: "{n} cards in demand", focus: "Open the market", blank: "No supply yet. Create the first." } },
  },
  // ---------- management ----------
  {
    id: "marketing", field: "management", label: "Marketing", match: ["marketing", "advertising", "digital marketing"],
    skin: { palette: "plum", motifs: [Megaphone, Target, ChartLine, Users, Palette, Globe], words: { heroKicker: "Campaign desk · today", heatmap: "Days live", doneLog: "Launched", cardsDue: "{n} cards to launch", focus: "Go live", blank: "Blank billboard. Launch the first idea." } },
  },
  {
    id: "people", field: "management", label: "HR and operations", match: ["human resource", "hrm", "operations", "supply chain", "logistics"],
    skin: { palette: "mint", scene: "gears", motifs: [Users, Workflow, Briefcase, HandHeart, Target, Cog], words: { heroKicker: "Stand-up · today", doneLog: "Delivered", blank: "Clear pipeline. Queue the first item." } },
  },
  // ---------- law ----------
  {
    id: "corporate-law", field: "law", label: "Corporate law", match: ["bba llb", "corporate law", "business law"],
    profile: { trackerLabel: "Matters" },
    skin: { palette: "blueprint", scene: "skyline", motifs: [Building2, Briefcase, ScrollText, Scale, Landmark, Receipt], words: { heroKicker: "Deal room · today", doneLog: "Deals closed", focus: "Open the file" } },
  },
  { id: "litigation", field: "law", label: "Criminal and constitutional law", match: ["ba llb", "criminal law", "constitutional"], skin: { motifs: [Gavel, Scale, Landmark, ScrollText, Users, Feather] } },
  // ---------- sciences ----------
  {
    id: "physics", field: "sciences", label: "Physics and astronomy", match: ["physics", "astronomy", "astrophysics"],
    skin: { scene: "cosmos", palette: "cosmos", motifs: [Orbit, Telescope, Magnet, Atom, Rocket, Zap], words: { heroKicker: "Observation log · today", heatmap: "Nights observed", doneLog: "Discoveries", cardsDue: "{n} cards in orbit", focus: "Begin observing", blank: "Empty sky. Chart the first star." } },
  },
  {
    id: "maths", field: "sciences", label: "Mathematics and statistics", match: ["mathematics", "maths", "statistics"],
    profile: { blocks: ["notes", "practice", "readings"], practiceKinds: ["Problem sets", "Proofs"], noteTemplates: ["Derivation", "Formula sheet"], aiStyle: "State the theorem precisely, then prove it line by line with a small example." },
    skin: { scene: "cosmos", palette: "blueprint", motifs: [Pi, Sigma, Shapes, Calculator, Ruler, ChartLine], timer: "ring", practiceLevels: ["Exercise", "Proof", "Challenge"], words: { heroKicker: "Working · today", heatmap: "Days of proof", doneLog: "Q.E.D.", cardsDue: "{n} lemmas to recall", focus: "Begin the proof", blank: "Empty set. Add the first element." } },
  },
  {
    id: "life-sciences", field: "sciences", label: "Biology and agriculture", match: ["biology", "botany", "zoology", "agriculture", "microbiology", "life science", "environment"],
    skin: { scene: "garden", palette: "garden", motifs: [Leaf, Sprout, Dna, Microscope, Flower2, TestTube], timer: "tree", words: { heroKicker: "Field notes · today", heatmap: "Growing days", doneLog: "Harvested", cardsDue: "{n} cards to water", focus: "Plant a session", blank: "Bare soil. Plant the first seed." } },
  },
  { id: "chemistry", field: "sciences", label: "Chemistry", match: ["chemistry"], skin: { palette: "plum", motifs: [FlaskConical, TestTube, Atom, Microscope, Magnet, Pill], words: { blank: "Clean glassware. Run the first reaction." } } },
  // ---------- arts ----------
  { id: "literature", field: "arts", label: "Literature and languages", match: ["literature", "english", "hindi", "linguistics", "journalism"], skin: { scene: "desk", palette: "counsel", backdrop: "parchment", motifs: [Feather, ScrollText, Globe, Drama, Palette, Music], timer: "hourglass", words: { heroKicker: "Manuscript · today", heatmap: "Writing days", doneLog: "Published", focus: "Pick up the pen", blank: "Blank page. Write the first line." } } },
  {
    id: "design", field: "arts", label: "Design and fine arts", match: ["design", "fine arts", "bfa", "fashion", "animation", "film"],
    profile: { trackerLabel: "Portfolio", blocks: ["notes", "board", "practice"], practiceKinds: ["Studies", "Sketches"], aiStyle: "Explain the idea, reference known works, and suggest a small exercise." },
    skin: { palette: "plum", motifs: [Palette, Camera, Shapes, Ruler, Feather, Drama], practiceLevels: ["Sketch", "Study", "Final"], words: { heroKicker: "Studio wall · today", doneLog: "On the wall", blank: "White canvas. Make the first mark." } },
  },
  {
    id: "social", field: "arts", label: "History, politics and psychology", match: ["history", "political", "psychology", "sociology", "social work", "geography"],
    skin: { palette: "counsel", scene: "courtroom", backdrop: "parchment", motifs: [Globe, Landmark, Brain, ScrollText, Users, Feather], words: { heroKicker: "Dispatch · today", heatmap: "Days in the archive", doneLog: "Archived", focus: "Open the archive", blank: "Archive empty. File the first paper." } },
  },
  { id: "performing", field: "arts", label: "Music and performing arts", match: ["music", "dance", "theatre", "performing"], profile: { blocks: ["notes", "practice", "logbook"], practiceKinds: ["Rehearsals", "Pieces"], logKinds: ["Rehearsal", "Performance"] }, skin: { palette: "plum", motifs: [Music, Drama, Radio, Feather, Palette, Users], practiceLevels: ["Warm-up", "Run-through", "Performance"], words: { heroKicker: "Call sheet · today", heatmap: "Rehearsal days", doneLog: "Performed", focus: "Curtain up", blank: "Quiet stage. Cue the first act." } } },
  // ---------- other ----------
  { id: "school", field: "other", label: "School", match: ["class 11", "class 12", "school", "cbse", "icse"], profile: { trackerLabel: "Projects" }, skin: { motifs: [GraduationCap, Ruler, Atom, Globe, Pi, Palette] } },
  { id: "exam", field: "other", label: "Competitive exam", match: ["upsc", "ssc", "gate", "jee", "neet", "cat", "banking exam"], profile: { blocks: ["notes", "practice", "readings"], practiceKinds: ["MCQs", "Mock tests", "Previous papers"], studyTip: "After every mock, spend as long on the mistakes as you did on the test." }, skin: { palette: "forge", scene: "cosmos", practiceLevels: ["Easy", "Medium", "Hard"], motifs: [Target, Rocket, GraduationCap, TrendingUp, Globe, Scale], words: { heroKicker: "Countdown · today", heatmap: "Training days", focus: "Start the clock" } } },
];

export function branchesFor(field: string): Branch[] {
  return branches.filter((branch) => branch.field === field);
}

/** The saved branch, but only if it belongs to the chosen field. */
export function findBranch(field: string, branchId: string | undefined): Branch | null {
  return branches.find((branch) => branch.id === branchId && branch.field === field) ?? null;
}

/** "B.Tech CSE (AIML)" → the AIML branch. The LAST matching words win, since courses go from general to specific. */
export function suggestBranch(course: string, field?: string): Branch | null {
  // Turn punctuation into spaces and pad, so we only match whole words ("cat" must not match "education")
  const text = ` ${course.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  let best: { branch: Branch; at: number } | null = null;
  for (const branch of branches) {
    if (field && branch.field !== field) continue;
    for (const words of branch.match) {
      const at = text.lastIndexOf(` ${words} `);
      if (at !== -1 && (best === null || at > best.at)) best = { branch, at };
    }
  }
  return best?.branch ?? null;
}
