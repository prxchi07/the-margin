import type { BackdropId, PaletteId, SceneId, TimerSkin, WidgetId } from "@/config/fieldSkins";

/*
  Every building block a look can use, with the name people see.
  Record<SceneId, …> makes TypeScript complain if a block is missing here,
  so a new scene or timer always shows up in "Build your own look".
*/
export const sceneOptions: Record<SceneId, string> = {
  datacenter: "Server room", clinic: "Clinic", courtroom: "Courtroom", market: "Trading floor", boardroom: "Boardroom", laboratory: "Laboratory",
  studio: "Art studio", desk: "Writing desk", neural: "Neural network", chip: "Circuit board", gears: "Machine room", skyline: "City skyline",
  cosmos: "Solar system", garden: "Garden",
};
export const paletteOptions: Record<PaletteId, string> = {
  circuit: "Circuit", clinic: "Clinic", counsel: "Counsel", ledger: "Ledger", boardroom: "Boardroom", lab: "Lab", studio: "Studio", desk: "Desk",
  synapse: "Synapse", volt: "Volt", forge: "Forge", blueprint: "Blueprint", mint: "Mint", garden: "Garden", cosmos: "Cosmos", plum: "Plum",
};
export const backdropOptions: Record<BackdropId, string> = {
  circuit: "Circuit", "ecg-grid": "Heart monitor", parchment: "Parchment", ledger: "Ledger", "planning-grid": "Planning grid",
  "graph-paper": "Graph paper", watercolor: "Watercolour", dots: "Dots",
};
export const timerOptions: Record<TimerSkin, string> = {
  ring: "Ring", tree: "Growing tree", xp: "XP bar", terminal: "Terminal", ecg: "Heartbeat", hourglass: "Hourglass", chart: "Rising chart",
  slides: "Slides", beaker: "Beaker", canvas: "Canvas",
};
export const widgetOptions: Record<WidgetId, string> = {
  heatmap: "Activity grid", vitals: "Attendance vitals", docket: "Deadline docket", ticker: "Attendance ticker", kpis: "Key results",
  elements: "Subject tiles", bookshelf: "Bookshelf", doneLog: "Recently done",
};

/** The ids of an options list, with their exact type (plain Object.keys only says "string"). */
export function idsOf<T extends string>(options: Record<T, string>): T[] {
  return Object.keys(options) as T[];
}
