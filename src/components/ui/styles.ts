/*
  Shared Tailwind class strings, so every form and button in the newer pages
  looks the same. They only use design tokens (bg-surface, border-border, …),
  so they follow the active theme automatically.
*/

export const inputClasses =
  "w-full rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent";

export const primaryButton = "rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90 disabled:opacity-50";

export const secondaryButton =
  "rounded-control border border-border px-3 py-2 text-sm text-text-muted hover:bg-surface-muted hover:text-text disabled:opacity-50";

// A sheet of paper: hairline border and a soft shadow underneath
export const cardClasses = "rounded-card border border-border bg-surface p-4 shadow-[0_1px_0_var(--border),0_8px_20px_-16px_rgb(0_0_0/0.35)]";

// Filter "tabs": the active one is underlined in ink, like a newspaper section tab
export const chipClasses = (active: boolean) =>
  `border-b-2 px-2 py-1 text-sm ${active ? "border-ink font-medium text-text" : "border-transparent text-text-muted hover:text-text"}`;
