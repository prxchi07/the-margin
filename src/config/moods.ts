/*
  What the mood tracker offers. The colours reuse the theme's own tokens, so
  every theme gets a matching scale.
*/
export const moodLevels = [
  { level: 1, label: "Rough", colour: "var(--danger)" },
  { level: 2, label: "Low", colour: "var(--warning)" },
  { level: 3, label: "Okay", colour: "var(--text-muted)" },
  { level: 4, label: "Good", colour: "var(--accent)" },
  { level: 5, label: "Great", colour: "var(--success)" },
] as const;

export type MoodLevel = (typeof moodLevels)[number]["level"]; // 1 | 2 | 3 | 4 | 5

export const moodTags = ["calm", "tired", "stressed", "excited", "lonely", "proud", "unwell", "with friends", "exercised", "time outside"];

export const sleepOptions = [
  { hours: 4, label: "under 5 h" },
  { hours: 6, label: "5–6 h" },
  { hours: 8, label: "7–8 h" },
  { hours: 9, label: "9 h +" },
];

/** Shown (gently) after several rough days. Tele-MANAS is India's free government mental-health helpline. */
export const supportNote = {
  text: "A few heavy days in a row. That happens, and it isn't a failure. Talking to a friend, family or your college counsellor can help. In India, Tele-MANAS is free, day and night:",
  phone: "14416",
};
