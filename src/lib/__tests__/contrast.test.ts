import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { themeIds } from "@/config/themes";
import { idsOf, paletteOptions } from "@/config/lookOptions";

/*
  Can you read the text in every theme? Contrast is how different two colours'
  brightness is, from 1 (identical) to 21 (black on white). The accessibility
  standard WCAG AA asks for at least 4.5 for normal text.
  This reads the REAL colours from globals.css, so new themes are checked too.
*/

const css = readFileSync("src/app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@import[^;]*;/g, "");

/** The colours set by every rule whose selector list contains this selector, in file order. */
function tokens(selector: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors.split(",").some((one) => one.trim() === selector)) continue;
    for (const [, name, value] of body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)) found[name] = value;
  }
  return found;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function brightness(colour: number[]): number {
  const [r, g, b] = colour.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: number[], b: number[]): number {
  const [light, dark] = [brightness(a), brightness(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// [text, background] pairs the app really uses
const PAIRS: [string, string][] = [
  ["text", "bg"], ["text", "surface"], ["text", "surface-muted"], ["text", "accent-soft"], ["text", "highlight"],
  ["text-muted", "bg"], ["text-muted", "surface"], ["text-muted", "surface-muted"],
  ["accent", "bg"], ["accent", "surface"], ["accent", "accent-soft"], ["on-accent", "accent"], ["on-accent", "danger"],
  ["danger", "bg"], ["danger", "surface"], ["warning", "bg"], ["warning", "surface"], ["success", "bg"], ["success", "surface"],
  ["sticky-text", "sticky"], ["screen-ink", "screen-bg"], ["monitor-line", "screen-bg"], ["screen-bad", "screen-bg"],
];

describe.each(themeIds.filter((id) => id !== "light"))("%s theme", (id) => {
  const own = id === "system" ? {} : tokens(`:root[data-theme="${id}"]`);
  const theme: Record<string, string> = { ...tokens(":root"), ...own };

  it("has readable text (contrast 4.5 or more)", () => {
    const failures = PAIRS.map(([text, back]) => ({ pair: `${text} on ${back}`, ratio: contrast(rgb(theme[text]), rgb(theme[back])) }))
      .filter(({ ratio }) => !(ratio >= 4.5))
      .map(({ pair, ratio }) => `${pair}: ${ratio.toFixed(2)}`);
    expect(failures).toEqual([]);
  });

  it("has readable field-coloured text", () => {
    const failures: string[] = [];
    for (const field of idsOf(paletteOptions)) {
      const colours = tokens(`[data-palette="${field}"]`);
      for (const n of [1, 2, 3]) {
        // the same mix as --field-ink-N in globals.css: 45% field colour, 55% text colour
        const ink = rgb(colours[`field-${n}`]).map((v, i) => v * 0.45 + rgb(theme.text)[i] * 0.55);
        for (const back of ["bg", "surface"]) {
          const ratio = contrast(ink, rgb(theme[back]));
          if (!(ratio >= 4.5)) failures.push(`${field} ${n} on ${back}: ${ratio.toFixed(2)}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});

it("uses the same night colours for a dark device as for the Night journal theme", () => {
  const device = tokens(":root:not([data-theme])");
  expect(Object.keys(device).length).toBeGreaterThan(15);
  expect(tokens(':root[data-theme="dark"]')).toMatchObject(device);
});
