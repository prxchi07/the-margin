/*
  Shared Tailwind class strings, so every form and button in the newer pages
  looks the same. They only use design tokens (bg-surface, border-border, …),
  so they follow the active theme automatically.
*/

export const inputClasses =
  "w-full rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent";

export const primaryButton = "rounded-control bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50";

export const secondaryButton =
  "rounded-control border border-border px-3 py-2 text-sm text-text-muted hover:bg-surface-muted hover:text-text disabled:opacity-50";

export const cardClasses = "rounded-card border border-border bg-surface p-4";

export const chipClasses = (active: boolean) =>
  `rounded-control px-3 py-1 text-sm ${active ? "bg-accent-soft font-medium text-accent" : "text-text-muted hover:bg-surface-muted hover:text-text"}`;
