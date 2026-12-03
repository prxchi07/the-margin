export const feedbackKinds = { broken: "Something's broken", idea: "An idea", love: "Something I like" } as const;
export type FeedbackKind = keyof typeof feedbackKinds;
export const FEEDBACK_MAX = 2000;

export type Feedback = { kind: FeedbackKind; text: string; page: string; device: string; build: string };

/** Keep only what we expect from the browser; null = not usable. */
export function cleanFeedback(raw: Record<string, unknown> | null): Feedback | null {
  const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
  const kind = text(raw?.kind, 20);
  const message = text(raw?.text, FEEDBACK_MAX);
  if (!Object.hasOwn(feedbackKinds, kind) || message === "") return null;
  return { kind: kind as FeedbackKind, text: message, page: text(raw?.page, 120), device: text(raw?.device, 200), build: text(raw?.build, 40) };
}
