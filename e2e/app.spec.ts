import { expect as baseExpect, test } from "@playwright/test";

// Patient checks: they still pass the moment they can, but a slow laptop (or CI) isn't called a failure
const expect = baseExpect.configure({ timeout: 15_000 });

/*
  Key journeys, each starting from a fresh demo (guest) account, which the
  app fills with a sample semester dated from today.
*/

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Subjects" })).toHaveCount(0); // no menu before signing in
  await page.getByRole("button", { name: /Emulator: sign in as test user|Try the demo/ }).click();
  // New accounts see the tour first
  await page.getByRole("button", { name: "Skip tour" }).click({ timeout: 20_000 });
  await expect(page.getByRole("dialog")).toHaveCount(0)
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
  await page.getByRole("link", { name: "Plan" }).first().click(); // opens on Tasks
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

test("mood: one tap saves, and it stays after a reload", async ({ page }) => {
  await page.goto("/mood");
  await page.getByRole("group", { name: "Mood" }).getByRole("button", { name: "Good" }).click();
  await page.getByRole("button", { name: "proud" }).click();
  await expect(page.getByRole("button", { name: "proud" })).toHaveAttribute("aria-pressed", "true"); // the app has reacted
  await page.reload();
  await expect(page.getByRole("group", { name: "Mood" }).getByRole("button", { name: "Good" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "proud" })).toHaveAttribute("aria-pressed", "true");
});

test("pet: adopt one, feed it a treat, and earn one back by finishing a task", async ({ page, isMobile }) => {
  await page.goto("/pet");
  await page.getByRole("textbox", { name: "Pet's name" }).fill("Mochi");
  await page.getByRole("button", { name: "Adopt Mochi" }).click();
  await page.getByRole("button", { name: "Treat (3)" }).click();
  await expect(page.getByRole("button", { name: "Treat (2)" })).toBeVisible({ timeout: 15_000 });
  await page.goto("/tasks");
  const open = page.getByRole("checkbox", { checked: false });
  await expect(open.first()).toBeVisible(); // the list has loaded
  const before = await open.count();
  await open.first().click();
  await expect(open).toHaveCount(before - 1); // it's been ticked off
  // Open the pet's panel, like a person would (a full reload this instant could beat the save)
  if (isMobile) await page.getByRole("button", { name: "Notepad and tools" }).click();
  await page.getByRole("button", { name: "Pet", exact: true }).click();
  await expect(page.getByText(/3 treats/)).toBeVisible({ timeout: 15_000 });
});

test("notepad: stays open across pages and becomes a normal page", async ({ page, isMobile }) => {
  await page.goto("/tasks");
  if (isMobile) await page.getByRole("button", { name: "Notepad and tools" }).click();
  await page.getByRole("button", { name: "Notepad", exact: true }).click();
  await page.getByRole("textbox", { name: "New note" }).click();
  await page.keyboard.type("Ask about 2PL");
  await expect(page.getByRole("textbox", { name: "Block 1: Type here…" })).toHaveValue("Ask about 2PL");
  await expect(page.getByText("saved ✓")).toBeVisible();
  if (!isMobile) {
    await page.getByRole("link", { name: "Study" }).first().click();
    await expect(page.getByRole("heading", { name: "Focus" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Block 1: Type here…" })).toHaveValue("Ask about 2PL");
  }
  await page.getByRole("link", { name: "Open larger" }).click();
  await expect(page.getByRole("heading", { name: "Pages inside this one" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Block 1: Type here…" })).toHaveValue("Ask about 2PL");
});

test("tour: shown once, walks through every step, and can be replayed", async ({ page, isMobile }) => {
  // beforeEach skipped it, so it must not come back
  await page.reload();
  await expect(page.getByRole("heading", { name: /Database Management Systems end-term/ })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Take the tour" }).first().click();
  await page.getByRole("button", { name: "Show me" }).click();
  for (let i = 0; i < 20 && (await page.getByRole("button", { name: "Next" }).count()) > 0; i++) await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("heading", { name: "Make it yours" })).toBeVisible();
  if (!isMobile) await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

// Any small PDF: in test mode the AI's answer is a fixed sample (DBMS CSE204 and Operating Systems CSE206, both in the demo)
const samplePdf = { name: "syllabus.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF") };

test("syllabus import works out the subjects and never duplicates", async ({ page }) => {
  await page.goto("/subjects");
  const before = await page.getByRole("link", { name: /Syllabus:/ }).count();
  for (let round = 0; round < 2; round++) {
    await page.getByRole("button", { name: round === 0 ? "Import from a file" : "Import another file" }).click();
    await page.locator('input[type="file"]').first().setInputFiles(samplePdf);
    await expect(page.getByText("Matches your Database Management Systems (same code)")).toBeVisible({ timeout: 20_000 });
    if (round === 1) await expect(page.getByText(/nothing new to add/).first()).toBeVisible(); // same file again
    await page.getByRole("button", { name: /^Save 2 subjects/ }).click();
    await expect(page.getByText("2 subjects updated.")).toBeVisible();
  }
  if (before > 0) await expect(page.getByRole("link", { name: /Syllabus:/ })).toHaveCount(before);
});

test("syllabus import inside a subject: picks the right one, warns about another", async ({ page }) => {
  await page.goto("/subjects/demo-dbms");
  await page.getByRole("button", { name: "Import syllabus" }).click();
  await page.locator('input[type="file"]').first().setInputFiles(samplePdf);
  await expect(page.getByRole("radio", { name: "Database Management Systems" })).toBeChecked({ timeout: 20_000 });
  await page.getByRole("radio", { name: "Operating Systems" }).check();
  await expect(page.getByText(/This looks like Operating Systems/)).toBeVisible();
  await page.getByRole("radio", { name: "Database Management Systems" }).check();
  await page.getByRole("button", { name: "Add to Database Management Systems" }).click();
  await expect(page.getByText("Syllabus added to this subject.")).toBeVisible();
  // A topic that was already ticked stays ticked
  await expect(page.getByRole("checkbox", { name: /ER diagrams/ }).first()).toBeChecked();
});

test("trash: undo brings back a task; a deleted subject can be restored with its attendance", async ({ page }) => {
  await page.goto("/tasks");
  await expect(page.getByText("DBMS quiz prep")).toBeVisible();
  await page.getByRole("listitem").filter({ hasText: "DBMS quiz prep" }).getByRole("button", { name: /Delete/ }).click();
  await expect(page.getByText("DBMS quiz prep", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("DBMS quiz prep", { exact: true })).toBeVisible();

  await page.goto("/subjects/demo-os");
  await page.getByRole("tab", { name: "Details" }).click();
  page.on("dialog", (dialog) => void dialog.accept()); // "are you sure?"
  await page.getByRole("button", { name: "Delete subject" }).click();
  await expect(page).toHaveURL(/\/subjects$/);
  await expect(page.getByText(/Deleted “Operating Systems”/)).toBeVisible();
  await page.goto("/trash");
  await page.getByRole("listitem").filter({ hasText: "Operating Systems" }).getByRole("button", { name: "Restore" }).click();
  await expect(page.getByText(/“Operating Systems” is back/)).toBeVisible();
  await page.goto("/subjects/demo-os");
  await expect(page.getByText("76%").first()).toBeVisible(); // the same attendance as before
});

test("privacy page opens without signing in, and feedback can be sent", async ({ page, isMobile }) => {
  await page.goto("/more");
  await page.getByRole("button", { name: "Send feedback" }).click();
  await page.getByRole("textbox", { name: "Your feedback" }).fill("The E2E robot likes it");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText(/thank you/)).toBeVisible();
  if (isMobile) return;
  const visitor = await page.context().browser()!.newPage();
  await visitor.goto("http://localhost:3001/privacy.html");
  await expect(visitor.getByRole("heading", { name: "Privacy", exact: true })).toBeVisible();
  await visitor.close();
});

test("new semester: old subjects are put away (not deleted), SGPA joins CGPA, and it can be reopened", async ({ page }) => {
  page.on("dialog", (dialog) => void dialog.accept());
  await page.goto("/grades");
  await expect(page.getByText("2 past semesters + this one")).toBeVisible();
  await page.goto("/semesters");
  await page.getByRole("button", { name: "Start a new semester" }).click();
  await page.getByRole("textbox", { name: "This semester is called" }).fill("Semester 3");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("radio", { name: "Put them away with this semester" }).check();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("textbox", { name: "The new semester is called" })).toHaveValue("Semester 4");
  await page.getByRole("button", { name: "Start Semester 4" }).click();
  await expect(page.getByText("New semester started")).toBeVisible();

  // A fresh start everywhere…
  await page.goto("/subjects");
  await expect(page.getByRole("link", { name: /Syllabus:/ })).toHaveCount(0);
  await page.goto("/tasks");
  await expect(page.getByText("DBMS quiz prep")).toHaveCount(0);
  await page.goto("/grades");
  await expect(page.getByText("3 past semesters + this one")).toBeVisible();
  // …but nothing lost: old subjects, notes and flashcards are still there
  await page.goto("/flashcards");
  await expect(page.getByText("DBMS").first()).toBeVisible();
  await page.goto("/semesters");
  await expect(page.getByRole("heading", { name: "Semester 3" })).toBeVisible();
  await page.getByRole("link", { name: /Database Management Systems/ }).click();
  await expect(page.getByText(/an earlier semester/)).toBeVisible();

  // Changed your mind? Reopen it.
  await page.goto("/semesters");
  await page.getByRole("button", { name: "Reopen" }).click();
  await expect(page.getByText("Back in Semester 3.")).toBeVisible();
  await page.goto("/subjects");
  await expect(page.getByRole("link", { name: /Syllabus:/ }).first()).toBeVisible();
  await page.goto("/grades");
  await expect(page.getByText("2 past semesters + this one")).toBeVisible();
});

test("connected AI app: a token from Settings can tick a topic, and stops working when revoked", async ({ page, request }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Create token" }).click();
  const token = (await page.locator("code", { hasText: /^shub_/ }).textContent({ timeout: 15_000 }))?.trim();

  /** Call one MCP tool the way Claude does: JSON-RPC with the token in a header. */
  const callTool = (name: string, args: object) =>
    request.post("/api/mcp", {
      headers: { Authorization: `Bearer ${token}` },
      data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
    });
  expect((await (await callTool("tick_topic", { subject: "DBMS", topic: "ACID properties" })).json()).result.isError).toBe(false);
  await page.goto("/subjects/demo-dbms");
  await expect(page.getByText("4 of 8 topics covered")).toBeVisible();

  await page.goto("/settings");
  page.once("dialog", (dialog) => dialog.accept()); // "Revoke …?"
  await page.getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText("No tokens yet.")).toBeVisible();
  expect((await callTool("list_tasks", {})).status()).toBe(401);
});
