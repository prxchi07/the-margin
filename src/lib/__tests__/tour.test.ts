import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { tourSteps } from "@/config/tour";
import { sectionsFor } from "@/config/navigation";

it("every tour step points at something that really exists", () => {
  const files = (readdirSync("src/components", { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx"));
  const code = files.map((f) => readFileSync(`src/components/${f}`, "utf8")).join("\n");
  const sections = sectionsFor([], "Board").map((s) => s.id);
  for (const target of tourSteps.flatMap((step) => step.targets)) {
    const section = target.match(/^section-(\w+?)(-phone)?$/)?.[1];
    if (section) expect(sections).toContain(section);
    else if (target.startsWith("tool-")) expect(code).toContain(`id: "${target.slice(5)}"`);
    else expect(code).toContain(`data-tour="${target}"`);
  }
});
