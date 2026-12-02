import { expect, test } from "@playwright/test";

/*
  Key journeys, each starting from a fresh demo (guest) account, which the
  app fills with a sample semester dated from today.
*/

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Emulator: sign in as test user|Try the demo/ }).click();
  // The demo front page: masthead + a lead story about the DBMS exam in six days
  await expect(page.getByRole("heading", { name: /Database Management Systems end-term in six days/ })).toBeVisible({ timeout: 20_000 });
});

test("front page: mark a finished class with one tap", async ({ page }) => {
  const section = page.getByText("Mark today's classes");
  // Only appears once the demo's early-morning classes have ended (always true after 10:00)
  test.skip((await section.count()) === 0, "classes haven't ended yet at this time of day");
  const presentButtons = page.getByRole("button", { name: "present" });
  const before = await presentButtons.count();
  await presentButtons.first().click();
  await expect(presentButtons).toHaveCount(before - 1);
});

test("quick bar adds a task with a date and priority", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard shortcut is a desktop feature");
  await page.keyboard.press("Control+k");
  const bar = page.getByRole("textbox", { name: "Quick bar" });
  await expect(bar).toBeVisible();
  await bar.fill("E2E viva prep friday high");
  // Wait until the bar has worked out the task before pressing Enter
  await expect(page.getByRole("option", { name: /Add task: E2E viva prep/ })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(page.getByText('Added "E2E viva prep"')).toBeVisible();
  await page.keyboard.press("Escape");
  // Move inside the app like a user (a full reload right after a write isn't a real-world step)
  await page.getByRole("link", { name: "Tasks" }).first().click();
  await page.getByRole("tab", { name: /All/ }).click();
  await expect(page.getByText("E2E viva prep")).toBeVisible();
});

test("flashcards: review a card and see the answer", async ({ page }) => {
  await page.goto("/flashcards");
  await page.getByText("DBMS").first().click();
  await page.getByRole("button", { name: /Review \d+ cards?/ }).click();
  await page.getByRole("button", { name: /Show answer/ }).click();
  await expect(page.getByText("Answer", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.getByText(/\d+ left/)).toBeVisible();
});

test("grades: projected SGPA and an end-term requirement", async ({ page }) => {
  await page.goto("/grades");
  await expect(page.getByText("Projected SGPA", { exact: true })).toBeVisible();
  await expect(page.getByText(/needs \d+\/70 in End-term/).first()).toBeVisible();
});

test("calendar: revision plan for today", async ({ page }) => {
  await page.goto("/calendar");
  await expect(page.getByText("Revision plan").first()).toBeVisible();
});

test("unknown pages show the 404 page", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { name: "Not in this edition" })).toBeVisible();
});

test("pages: write in a subject, it saves by itself, and survives a reload", async ({ page }) => {
  await page.goto("/subjects/demo-dbms?tab=pages");
  await expect(page.getByText("Normalization in one page")).toBeVisible();
  await page.getByRole("button", { name: "New page", exact: true }).click();
  await page.getByRole("textbox", { name: "Page title" }).fill("Transactions");
  await page.keyboard.press("Enter");
  await page.keyboard.type("# ACID");
  await page.keyboard.press("Enter");
  await page.keyboard.type("- atomic");
  await page.keyboard.press("Enter");
  await page.keyboard.type("consistent");
  await page.getByRole("button", { name: "Checklist" }).click(); // turns the line into a checklist item
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  await expect(page.getByText("saved ✓")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Page title" })).toHaveValue("Transactions");
  await expect(page.getByRole("textbox", { name: "Block 1: Heading" })).toHaveValue("ACID");
  await expect(page.getByRole("textbox", { name: "Block 2: List item" })).toHaveValue("atomic");
  await expect(page.getByRole("textbox", { name: "Block 3: To do" })).toHaveValue("consistent");
});
