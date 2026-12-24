# The Margin (formerly StudyHub) — Progress log

Read this with `PLAN.md` at the start of each session. Newest entries at the top.

## Current status
**MCP connector extended (2026-12-23), not deployed yet.** 14 tools (was 7): new get_timetable, get_grades, get_revision_plan,
get_due_flashcards, create_page, mark_task_done, tick_topic. 300 calls per person per day; cards of archived decks no longer count
as due; subjects can be found by initials ("DBMS"). Settings has steps for claude.ai. Tested on the emulators over HTTP; a real
Claude app still has to be connected after the deploy. Decision: no OAuth, because claude.ai custom connectors accept a token
in a request header (Claude's docs, read 2026-12-23). OAuth would only be needed for a one-click listing in Claude's directory.

**Renamed to The Margin and redesigned (2026-12-01):** newspaper front page on notebook paper — see CLAUDE.md "Design system".
**All 7 phases built (overnight session 2026-12-01).** Phases 1–3 earlier; Phase 4 (building blocks +
Stats), Phase 5 (AI adapter, AI flashcards, assistant with RAG), Phase 6 (MCP connector), Phase 7 (themes,
quick add, Vitest tests, README, deploy config) built and tested on the Firebase emulators.
**Not done yet = things only the user can do** (see "For you" below): real-AI test, Admin credentials,
real Claude connection, deploy.

## For you (in this order)
1. **Try it** at http://localhost:3000: Grades, Calendar, Weekend edition (More), Ctrl+K, demo button on the
   sign-in screen (needs step 3), sharing, Settings → Your data / Class reminders.
2. **Real AI test** (Gemini was overloaded earlier): syllabus import, timetable photo import, AI cards, assistant.
3. **Firebase console** (project studyhub-9a7c9): Authentication → Sign-in method → enable **Anonymous** (for
   "Try the demo"); consider auto-deleting old anonymous accounts.
4. **Turn on Firebase Storage** (Firebase console → Build → Storage → Get started; pick the same region as
   Firestore if offered), then **deploy both rule files**:
   `npx firebase deploy --only firestore:rules,storage --project studyhub-9a7c9`
5. **Admin credentials on your laptop** (Firestore AI limit, connector tokens, account delete against the real
   project): `gcloud auth application-default login`. Without it: AI limit falls back to memory; tokens and
   account delete show an error.
6. **Grade scale:** check the default 10-point scale and the Amity template (30 internal + 70 end-term)
   against your real evaluation scheme; edit on the Grades page.
7. **GitHub:** create a repo, push, and CI runs automatically (I didn't push anything).
8. **Deploy (App Hosting):** budget alert first; fill `apphosting.yaml`; Gemini secret; optional App Check
   (register reCAPTCHA v3, set `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, then `APP_CHECK_ENFORCE=true`, and enforce in
   the console). Add the hosted domain to Firebase Auth "Authorized domains".
9. Optional: `OPENROUTER_API_KEY`; Sentry (needs an account) — `/api/client-error` logs crashes meanwhile.

## Next steps (building)
1. Connect a real Claude app to the MCP server (Settings → Connect an AI app); real push reminders
   (Firebase Cloud Messaging + a scheduled job) so reminders work with the app closed.
2. Embeddings for retrieval (BM25 works on words; embeddings would match meaning).
3. User interviews (one student per field), then tune field profiles.

## Open issues / to decide
- **Not tested with real services:** Gemini (overloaded during the session), OpenRouter (no key), MCP tools
  against the real project (needs Admin credentials), a real Claude client connecting (tested with curl
  JSON-RPC calls in both the 2026-07-28 and 2025 styles instead).
- AI daily limit: in Firestore now, but falls back to memory if Admin credentials are missing (logs a warning).
- Class reminder notifications only work while the app is open/installed and alive (no server push yet).
- Grade scale and Amity template are assumptions — the user must check them.
- MCP uses personal connector tokens, not OAuth: fine for Claude Code and claude.ai custom connectors; only a listing in
  Claude's connector directory would need OAuth.
- Themes: accent buttons use `text-white`; in Rain/Dark the white-on-accent contrast is a little low (~4:1).
  A proper fix is an `--on-accent` token. Game theme renames Tasks/Focus/Stats only in the sidebar.
- npm 10.9.3 crashes ("edgesOut") resolving Vitest's optional browser peers; Vitest was installed with
  `--legacy-peer-deps` once. Plain `npm install` works afterwards. Updating npm would likely fix it.
- Import banner on SHARED computers (see earlier note); Google pop-up sign-in on phones (consider redirect).
- `npm audit`: grpc-js warnings come from Firebase (server-side only); firebase-admin added more transitive ones. Recheck later.
- Stray `~/package-lock.json`; unused starter images in `public/` (ask before deleting).
- Design: per-subject colours not done; the dark-mode highlighter is faint (readable, ~4.9:1).
- Delete confirmations (`window.confirm`) can't be clicked by the test browser — check by hand
  (notes, board, readings, logbook, tokens).

---

- **Dictation not tested with a real microphone** (only a fake speech engine); try it in Chrome and Safari.

## Log

### 2026-12-04 — Start a new semester
- /semesters: 3 steps (marks → SGPA into CGPA, what comes along, new name). Old subjects, attendance and timetable are
  archived, not deleted; Reopen undoes it. Today suggests it once every exam date has passed.
- Checked all 17 pages after a switch: only kept tasks/decks and history (focus sessions, linked notes) show old names.


### 2026-12-03 — Safety batch
- Trash with Undo (30 days), feedback, privacy page, security headers, uploads straight to the server (no 60 s cut-off).
- Tested: files kept until emptied, a subject with 900 attendance records undone, expiry, other users refused.
- Still to do: scheduled backups and App Check (owner's decision), not yet deployed.
- GitHub: private repo prxchi07/the-margin, CI green.


### 2026-12-02 — AI answers stream on the short address
- The chat alone calls the server's own address (CORS: only https://the-margin.web.app); falls back to the short address.
- Before: 3.0 s then all at once; long address 1.0 s, word by word. Live result still to be measured after the deploy.


### 2026-12-02 — Demo accounts clean themselves up
- Sign-out or "Start my own": deleted at once. Window closed: after 10 min. No signal: after 2 silent hours; demos that never
  reported: after a day. Runs when anyone has the app open. Real accounts (email, phone or linked sign-in) are never touched.
- Tested on emulators with 7 kinds of account. Not yet run on the real project.


### 2026-12-02 — Automatic updates after a deploy
- Idle tabs (2 min, or 30 s in the background) reload once by themselves; otherwise the next menu click brings the new
  version, or a note offers Refresh. Never over typing, uploads, imports, dictation, reviews, a running timer or open panels.
- Tested with two real builds. Pages opened BEFORE this version went live need one last manual refresh.


### 2026-12-02 — LIVE
- App: https://the-margin--studyhub-9a7c9.us-central1.hosted.app (App Hosting, backend `the-margin`, us-central1, Node 22,
  deployed from this laptop). 
  **Main address: https://the-margin.web.app** = Firebase Hosting REWRITE to the Cloud Run service (which allows public calls:
  allUsers run.invoker, approved by the owner; undo: `gcloud run services remove-iam-policy-binding the-margin
  --region us-central1 --project studyhub-9a7c9 --member=allUsers --role=roles/run.invoker`, then restore a redirect).
  Hosting sets no-cache on pages (Next sends a year-long s-maxage). Hosting cuts requests off at 60 s: long AI imports may fail.
- Redeploy: `npx firebase deploy --only apphosting:the-margin --project studyhub-9a7c9`. Only if firebase.json hosting changes: `--only hosting:the-margin`.
- AI limits: 30 per person, 3 per guest, 60 for all guests per day. Budget alert: 100 rupees a month (alerts only, no cap).
- Checked live: pages load, APIs refuse signed-out calls, the Gemini key is not in any browser script.
- Waiting: Anonymous sign-in must be enabled for the demo. NOT checked live: Google sign-in, AI streaming on the short address, AI with the real key on the server, uploads, a real phone.
- To do: security headers, App Check, own domain (then update the redirect and Authorized domains).


### 2026-12-02 — Syllabus import works out the subject, safe re-import
- Labels in the review: New subject / Matches your X (same code, name or initials) / Not sure, pick one (must choose).
- Import button inside a subject's Syllabus tab; warns if the file looks like another subject.
- Importing again adds only missing units and topics and keeps ticks; blanks filled, nothing typed is overwritten.
- Tests: 163 unit, E2E 25 passed / 1 intentional skip, import opened in dev mode (0 errors). Sample AI answers only:
  real Amizone files still untested. A topic already in a DIFFERENT unit is added again (units are compared, not the whole subject).


### 2026-12-02 — First-login tour, adopt-a-pet on the checklist
- Tour (`config/tour.ts`, `components/tour/`): once for new accounts and the demo (`profile.tourDone === false`), skippable,
  Esc/arrow keys, 9 steps (8 on phones); replay from the name menu or Settings. New UI worth showing = `data-tour` + a step.
- Dev server: stale module crash in the pet panel (see CLAUDE.md quirk).
- **Next: go live** (GitHub, budget alert, App Hosting).


### 2026-12-02 — Calmer layout: 5 sections, little side icons
- Menu from 16 lines to 5 (Today, Plan, Subjects, Study, Pages) with tabs; account menu under the name; all URLs unchanged.
- Right edge: notepad tab + Ask AI, Mood, Pet icons opening one panel that stays open across pages. Phones: one round button.
- Pet on every page (also while writing, and on phones). Logbook page retired: "log" page starter with a totals row.
- E2E caught: fast typing in an empty notepad made a page per letter (fixed).
- Tests: 147 unit, E2E 19 passed / 1 intentional skip. Not measured: pet on a real phone (battery, smoothness).


### 2026-12-02 — Mood tracker and 3D pet
- **Mood**: one tap (front page or /mood), optional sleep, tags, note with mic; month view; careful patterns; a kind note
  with Tele-MANAS (14416) after several rough days. Not readable by any AI (test-guarded). In data export.
- **Pet**: 6 animals / 18 coats built from code, adopt + name, touch zones, treats, ball, nap, 4 tricks by bond, 5 things to
  wear, room with day/night window; cheers when you finish things, studies beside the focus timer, sleeps at night; corner
  companion on computers (drag, hide). Speaks only true, kind lines.
- Performance: the first corner pet made clicks under load spike to 7.5 s; lite version's worst was 1.0 s (no pet: 0.3 s).
- E2E caught: a treat was lost if you finished something before the pet had loaded (now queued).
- Tests: 142 unit, E2E 17 passed / 1 intentional skip.


### 2026-12-02 — Pages inside subjects, dictation, React #418 fixed
- **Pages**: 8 block types, one toolbar, autosave (also on leaving), Enter/Backspace behave like a text editor, optional
  "- ", "# ", "[] ", "> " shortcuts, undo delete, pages inside pages, starters from the field's note templates.
- **Subjects → Pages & files**: pages, notes and every file of the subject; uploading a file makes a page for it.
- Pages are in search, the quick bar, the AI assistant, AI flashcards, MCP search, data export and account delete.
- **Mic** on pages, notes, assistant, board, logbook, flashcards: en-IN / en-US / hi-IN, privacy note first time.
- **#418**: the sidebar hydrated after sign-in was restored. Fixed in `useAuth`: 0 of 120 loads (was about half).
- Tests: 129 unit, E2E 13 passed / 1 intentional skip.


### 2026-12-02 — Branches, own look, living 3D, field look everywhere
- **Branches** (`config/branches.ts`, 27): name, tools, practice kinds, scene, colours, words per specialisation;
  suggested from the course name, always the user's choice (onboarding + Settings). The AI assistant knows it too.
- **One resolver** `lib/look.ts` + `useLook()`: field → branch → own choices. Colours moved from fields to 16 palettes.
- **Build your own look** (Settings): scene, colours, texture, timer, widgets, Surprise me, reset.
- **3D reacts to your data** (`lib/sceneData.ts`): 6 new scenes (neural, chip, gears, skyline, cosmos, garden), the 8 old
  ones rewired, a caption says what is shown. Sparks + flying icons when something is finished.
- **Every page**: header tiles + coloured rule; `EmptyState` with the field's objects and words.
- **Performance lesson:** the first version was ~2x slower than before under load (E2E caught it; fps did not).
  Instancing + 30 fps made it faster than before: 1–4 s vs 2–15 s for a click with 4 browsers on an overloaded Mac.
- Tests: 116 unit, E2E 11 passed / 1 intentional skip.

### 2026-12-02 — Fixes: AI models, honest headlines, contrast, loading
- **AI:** default model is now `gemini-3.5-flash-lite` (then 3.8-flash, 3.5-flash); 3.8 hung 90 s / 503, 3.5 was 503,
  `gemini-2.5-flash` is closed to new users. 40 s limit to START answering. FIRST REAL END-TO-END TEST through the
  app (real key, emulator data): syllabus 3.5 s, timetable 1.8 s, text 0.9 s, flashcards 0.8 s, chat 1.3 s, all correct.
  Text PDFs only; phone photos and real Amizone files still untested.
- **Headlines** claim only what data shows; a close exam without open topics is now reported.
- **Contrast test** over all 14 themes and 8 fields (`contrast.test.ts`, WCAG 4.5); fixed Forest, Sakura, Autumn;
  field-coloured text uses `--field-ink-N`.
- 3D placeholder + earlier download (scene itself not measurably faster); Cmd K hint; kicker and tile padding.
- Both rule files deployed to studyhub-9a7c9 (user, 2026-12-02).

### 2026-12-02 — Field skins with WebGL 3D, 8 more themes, motion
**Why:** user wanted it to "stand out visually": 3D, transitions, and field-based looks (examples given were
examples — build the idea, not just the examples). Same for themes: Forest/Rain/Game were examples of a kind.
- **Field skins** (`src/config/fieldSkins.ts`): per field a WebGL scene, background texture, objects (icons used in
  sidebar/masthead), signature widgets, timer picture, practice levels and words. All pieces are shared and
  reusable; a new field is one config entry. Colours: `--field-1/2/3` under `[data-field]` (ThemeApplier).
- **WebGL** with `three` 0.187 + `@react-three/fiber` 9.8 (new packages, free/MIT): 8 scenes built from code
  (datacenter, clinic, courtroom, market, boardroom, laboratory, studio, desk) in `src/components/scene3d/`.
  Lazy-loaded only on the front page (~246 KB gzip, not in the initial download), pauses off-screen, still frame
  with reduce-motion, icon fallback without WebGL. Courtroom scales tip with attendance; market candles = focus.
- **Widgets** (`FieldWidgets.tsx`): heatmap, vitals (ECG attendance), docket, ticker, KPIs, element tiles,
  bookshelf, done log — any field can use any.
- **Timer pictures**: + terminal, ECG, hourglass, chart, slides, beaker, canvas (theme can override field).
- **Themes**: registry `src/config/themes.ts` (+ token blocks in globals.css); 8 new: Space, Ocean, Sakura,
  Lo-fi café, Neon city, Snow day, Autumn, Terminal, each with a CSS background effect; picker with previews.
- **Motion**: page transitions with React `<ViewTransition>` in `app/template.tsx` (sidebar links tag
  "nav-page"), 3D tilt on cards (`TiltLayer`, class `tilt-card`), staggered `.reveal` entrance.
- **Verified** on emulators: every field's scene + widgets rendered (screenshots), Space/Neon/Sakura themes,
  terminal + ECG timers, practice levels, sidebar navigation with transitions and no console errors, phone layout,
  three.js not in the first download, Playwright 11/11, lint, types, 67 unit tests, build.
  Fixed during testing: duplicate element symbols, empty-looking heartbeat line (now a travelling pulse),
  sparse bookshelf, too-strong watercolour texture, hex colours in timer screens → tokens.
- Note: Firebase packages recommend Node 24 (npm prints EBADENGINE warnings; works on Node 22). Upgrade later.

### 2026-12-02 — Note attachments, imports that survive page changes, AI fallback
**Why:** user wanted to upload documents to notes; a syllabus import stopped when switching pages; it felt slow.
- **Imports keep running**: the upload now lives in an app-wide store (`importJobs.ts`); a sticky note in the
  corner shows "reading your syllabus… 23s" / "ready — review it →" on other pages; the review waits on return.
  Warns before closing the tab during an upload. Elapsed-seconds progress instead of a frozen message.
- **Speed/reliability**: Gemini was returning 503 (overloaded); the "empty 404s" were a zsh bug in my test
  commands (`$m:generateContent` is mangled; write `${m}`), not Google. Added automatic model fallback (GEMINI_MODEL → GEMINI_FALLBACK_MODELS,
  default gemini-3.5-flash, gemini-2.5-flash) with a 75 s limit per model; big photos are shrunk in the browser
  to ≤2000 px JPEG before upload.
- **Note attachments** (PDF, Word, photos, max 8 per note, 10 MB): original in Firebase Storage
  (`storage.rules`: owner-only, type + size checked, no overwrites), text extracted (`/api/extract-text`:
  Word = instant, no AI; PDF/photo = AI, counts towards the limit) and stored on the note for search and the
  assistant. Open, "Put text in note", Remove; deleting a note or the account deletes its files.
- **Verified on emulators (auth, firestore, storage):** 10 Storage rule checks (owner OK; other user, signed-out,
  HTML, 11 MB and overwriting refused); extract-text for Word / PDF / fake; account delete removes files;
  browser: attached a PDF → paperclip, text searchable ("CPU scheduling" found via the attachment), stored file
  downloads for its owner; started an import and left the page → "ready" note → review waiting; Playwright
  11/11; lint, types, 67 unit tests, build. Bug found: the Storage rule allowed overwrites → added `resource == null`.

### 2026-12-02 — Upload hardening: real file types + Word (.docx) import
- The server no longer trusts the browser's file type: `src/lib/fileSignature.ts` reads the magic bytes
  (PDF, PNG, JPEG, WebP, HEIC/HEIF, DOCX = ZIP containing word/document.xml). 3 tests incl. fakes.
- Word files: text extracted with `mammoth` 1.13.0 (new package, BSD licence) in `ai/upload.ts`, capped at
  60k characters, sent to the AI as fenced data; PDFs/photos still go as files. Syllabus + timetable imports.
- Browser check accepts by type OR file name (browsers often send no type for .docx/.heic).
- Verified on emulators with real files: .docx (with and without a type) and PDF accepted on both routes;
  HTML renamed .pdf → 415; broken/fake Word files → 400 with a clear message; mammoth output checked.

### 2026-12-01 — "Do everything": deploy safety, grades, calendar, sharing, AI streaming, CI
**Built**
- Deploy safety: AI daily limit in Firestore `users/{uid}/usage/{date}` (transaction; memory fallback without
  Admin credentials); optional App Check (client token + server check when `APP_CHECK_ENFORCE=true`); Google
  sign-in falls back to redirect when pop-ups are blocked; PWA (`manifest.ts`, generated `/icon/192|512`, `sw.js`).
- Demo: "Try the demo" = guest account seeded with a sample semester dated from today (`demoData.ts`,
  DemoSeeder, DemoBanner with "Start my own" that deletes the demo account).
- Your data: JSON export; `DELETE /api/account` (recursive delete, tokens, shares, auth user).
- Grades/CGPA (`grades.ts`, /grades): assessments per subject (Amity-style template), projected grade,
  "needs X/70 in End-term", SGPA/CGPA with past semesters, target CGPA → SGPA needed, editable grade scale.
- Calendar (/calendar): month grid (exams, tasks, board, holidays), holidays; revision planner (`planner.ts`,
  greedy by "most behind" exam, revision day before each exam, unscheduled topics reported); front page
  "Revise today".
- Class reminders: front page "Mark today's classes" (one tap); optional notifications while the app is
  open/installed (`ClassReminders`, Settings toggle, per device).
- Timetable from photo (`/api/import-timetable`, `cleanTimetable`, review UI); shared `ai/upload.ts`.
- Sharing by code (`share.ts`, `useShares`, /share, Settings "Your shared items"); rules for `shares`.
- AI: streaming answers (SSE from Gemini/OpenRouter → text stream), clickable sources, saved chats (`chats`).
- UI: first edition (welcome + getting-started checklist), weekend edition (/weekly), subject ink colours,
  stamp/highlighter animations, Ctrl+K quick bar (pages + quick-add task), wider layout, error/404 pages,
  `/api/client-error` logging.
- Engineering: 64 unit tests; Playwright E2E (`e2e/`, desktop + phone, against emulators); GitHub Actions CI
  (`.github/workflows/ci.yml`: lint, tests, build, types; E2E with emulators + Java).
**Verified:** lint, types, 64 unit tests, build; Playwright 11/11 (1 intentional skip) three runs in a row;
curl: Firestore AI limit (3 OK, 4th 429, usage doc written, users can't write it — 403), App Check enforced
→ 403, timetable sample import + cleaning, chat stream, client-error 204, manifest/icons/sw 200; share rules
(9 checks incl. impersonation, smuggled fields, listing others, overwrite/delete by others); account delete
removes data, tokens, shares and login, and another user's call doesn't touch it; in the browser: demo seeding,
grades maths checked by hand (SGPA 8.50, CGPA 8.69, needs 9.70), calendar, weekly, quick bar, share code
round-trip (lowercase + space accepted), export.
**Bugs found and fixed:** quick bar chose "Add task" over a matching page; grades names cut off in two
columns; flaky E2E (full reload right after a write) → in-app navigation. Test-only artifact: old browser tabs
signed in to a restarted emulator broke a new tab's Firestore access (shared offline cache) — not a user issue.
**Packages added:** `@playwright/test` 1.65.1 (dev; Chromium test browser ~100 MB in ~/Library/Caches).

### 2026-12-01 — Redesign: "The Margin"
**Why:** the user found the UI "very basic" and then the first redesign options "generic". Chose a concept
instead of a palette: a newspaper front page printed on notebook paper (combining two of three proposed concepts),
and renamed the app **The Margin** (notebook margin + the attendance margin above 75%).
**Done**
- Tokens rewritten (Paper, Night journal, Forest, Rain, Game) + new tokens `ink`, `rule`, `margin`, `highlight`,
  `sticky`, `on-accent` (fixes white-on-accent contrast). Fonts: Instrument Serif, Caveat, Space Grotesk (next/font).
- Installed `lucide-react` 1.73.0 (icons in sidebar, phone bar, More page).
- `src/lib/frontPage.ts`: rule-based lead story (exam with open topics → low attendance → overdue tasks → cards
  due → attendance edge → all clear) + issue number; 6 tests (caught a "classs" plural bug).
- Front page rebuilt as a newspaper; sidebar = notebook margin with highlighter on the active page; newspaper
  section headers on every page; tasks on ruled paper with handwritten "urgent!"; attendance and dashboard stamps;
  subject index-card tabs; flashcards as index cards that flip (answer in handwriting); serif timer and figures;
  newspaper-style sign-in and onboarding.
- Verified: lint, types, 44 tests, build; emulator walk-through of all 16 pages (no console errors) in Paper,
  Night journal and Game; phone width without horizontal scroll; flip shows the next card face up.

### 2026-12-01 (overnight) — Phases 4–7: the rest of the app
**Phase 4 — building blocks + Stats**
- Field profiles gained `blocks` (which tools show in the sidebar) and `logKinds`; navigation is built per
  field (`navItemsFor`); More lists every page.
- Notes (13 templates in `src/config/noteTemplates.ts`, draft + Save, search), Practice (week total, streak,
  accuracy, 14-day bars), Board (kanban, ← → buttons, safe links only), Reading list, Logbook (hours).
- Stats page (week/month/semester): focus per day, time by subject, review accuracy (new `reviewDays/{date}`
  counters written with `increment()` on each review), practice, attendance this period, syllabus.
- Dashboard "Coming up": board items due within 7 days + current readings.
**Phase 5 — in-app AI**
- `src/lib/server/ai/providers.ts`: `AIProvider` interface, Gemini + OpenRouter classes, sample provider for
  emulator tests. `guard.ts` (setup + ID token), one daily limit for all AI (`AI_DAILY_LIMIT`, default 30).
- `/api/ai/flashcards` (+ `cleanCards`), `/api/ai/chat` (BM25 retrieval in `src/lib/retrieval.ts`, numbered
  sources, "sources are data, not instructions"), `/api/ai/status`. UI: `/assistant`, "Make cards with AI" on decks.
**Phase 6 — MCP connector**
- Checked the spec: current MCP version is **2026-07-28** (stateless: no initialize, `server/discover`,
  `MCP-Protocol-Version`/`Mcp-Method`/`Mcp-Name` headers, `resultType`). `/api/mcp` serves it AND 2025 clients.
- 7 tools (read + create only), connector tokens (hash-only storage, max 5, revocable) via `firebase-admin`.
**Phase 7 — polish**
- Themes Forest (growing tree), Rain (CSS rain, off with reduce-motion), Game (Quests, XP bar, square/pixel);
  `src/config/themes.ts`. Quick add for tasks (`src/lib/quickAdd.ts`). Vitest 4.1.12: 38 tests (brute-force
  attendance, SM-2, dates/tasks, AI cleaning, retrieval, blocks, stats, quick add). README, `.env.example`,
  `apphosting.yaml` (not deployed).
**Verified:** lint, type check, build, 38 tests; emulator runs of every new page; API checks (401/400/413/
429-style limits, header/version errors, Origin 403, ownership of tokens, rules deny `connectorTokens`);
all 16 pages without console errors; phone width without horizontal scroll.
**Bugs found and fixed:** "1 days"; Forest made multi-line boxes oval (pill radius → only buttons);
lint rule against setState in effects (`useAiStatus` rewritten); stale Turbopack cache served old CSS.
**Packages added:** `firebase-admin` 14.5.1, `vitest` 4.1.12 (dev). **Config changed:** `test` script,
`vitest.config.mts`, `.gitignore` allows `.env.example`, `firestore.rules` (explicit deny), `apphosting.yaml`.

**Concepts learned**
- Strategy pattern (AI providers), RAG and BM25/IDF, prompt injection and least privilege (read+create tools),
  JSON-RPC and MCP, hashing tokens, Admin SDK vs security rules, DNS rebinding / Origin checks, unit tests and
  brute-force testing, design tokens for themes, `prefers-reduced-motion`, build caches.

### 2026-12-01 — AI syllabus import (PDF or photo) with review
**Done**
- Decided: keep manual entry AND add AI import; AI only fills a draft the user reviews and edits.
- No new packages: Gemini called with `fetch`; ID tokens verified via Identity Toolkit REST.
- Docs check: ai.google.dev now redirects to aistudio.google.com; `responseSchema` is marked deprecated and
  the docs didn't clearly confirm the replacement, so we use JSON mode + our own validation, and make the
  model a setting (`GEMINI_MODEL`, default `gemini-3.8-flash`, marked Stable on the models page).
- Route `POST /api/import-syllabus` with checks in cheapest-first order; `cleanExtraction` validates AI JSON.
- `SyllabusImport` UI: upload (PDF/photo, 10 MB) → review (edit name/code/credits, units, topics one per
  line, untick, "new subject" vs "add units to existing" — auto-matched by code/name) → save via the same
  functions as manual entry.
- Tests: cleaning step vs garbage/messy/oversized answers (throwaway script, all pass); API checks on the
  emulator build — no/fake token 401, .txt 415, 11 MB 413, no file 400, 3 OK then 429 with limit 3,
  GET 405; UI flow with the sample answer — match to existing subject (case-insensitive code), cleaning
  visible in review, edits saved, merge added 9 topics without a duplicate subject; no console errors.
- NOT yet tested with the real Gemini API (no key yet).

**Concepts learned**
- Route Handlers (server API), HTTP status codes (400/401/405/413/415/429/502), verifying ID tokens on the
  server, keeping secrets out of `NEXT_PUBLIC_`, multimodal AI input as base64, JSON mode, validating
  untrusted AI output, rate limiting, human-in-the-loop design, `server-only`.

### 2026-12-01 — Phase 3: subjects, syllabus, timetable, attendance
**Done**
- Logic (`src/lib/`): `attendance.ts` (summary, can-skip / must-attend with an epsilon for float error,
  levels none/safe/edge/low, floor-rounded %, advice sentence, per-subject rule fallback), `syllabus.ts`
  (units/topics, immutable add/toggle/remove, progress), `subjects.ts` (Subject type with counters, next exam),
  `timetable.ts` (slots Mon=0…Sun=6, per-day sorting, deterministic record id `date_slotId`, 12-hour times),
  `dates.ts` (+ `daysBetween`, `dayOfWeek`).
- Tested with a throwaway Node script, incl. a brute-force proof that can-skip/must-attend are exactly
  right for 7 rules × every attended/total up to 60 classes.
- Data: `useSubjects` (add = save, edit = merge update), `useTimetable`, `useAttendanceRecords`;
  `useAttendanceActions` writes record + counters in one batch with Firestore `increment()` (re-marking a
  timetable class replaces its record and adjusts counters by the difference); deleting a subject removes
  its records and slots. `useUserCollection` gained `update(id, changes)`.
- Pages: `/subjects` (add with validation, cards with attendance meter, syllabus %, next exam),
  `/subjects/[subjectId]` (tabs: Syllabus editor, Attendance with extra-class marking + history/remove,
  Details incl. own min % and exam dates, delete), `/attendance` (mark any day's timetable classes in one tap,
  all subjects worst-first, weekly timetable editor), `/more` (phone list of all pages).
- Dashboard: attendance section (classes today, low/edge subjects with advice). Tasks: subject suggestions
  from your subjects (`<datalist>`). Phone bar: Home, Tasks, Attend, Cards, More.
- Verified on emulators: subject validation, per-subject 80% rule, timetable incl. end-before-start check,
  marking + re-marking (no double count), worst-first order, advice maths on screen, extra class + remove
  (6/7 → 85% → back to 6/6), other-device increment preserved through syllabus/details edits (6/6),
  dashboard warning, cascade delete, phone layout (no horizontal scroll), no console errors.

**Bug found and fixed:** two quick syllabus edits (or subtask ticks) lost the first edit — the second was
built from the value before the first had come back from Firestore. New `useChainedEdits` hook: for 2 s after
your own edit, the next edit builds on your latest result. Used by the syllabus editor, exam dates and task
rows. Re-tested: three fast topic adds and two fast ticks all saved.

**Concepts learned**
- Floating-point error and epsilons; why to round percentages down; brute-force testing of formulas;
  atomic `increment()` vs read-modify-write; batched writes keeping records and counters in sync;
  deterministic ids for idempotent marking; race conditions between quick UI actions and async saves;
  `Omit<>`, `flatMap`, computed object keys, `<datalist>`.

### 2026-12-01 — Phase 2B: onboarding, field profiles, Settings
**Done**
- `src/config/fields.ts` — 7 field profiles + "Something else": label, "you'll get", tracker name, note
  templates, practice kinds, AI style, study tip. Most of it is used by Phase 3–5 modules; the dashboard tip
  already uses it.
- `src/lib/profile.ts` — Profile type/defaults (stored at `users/{uid}/settings/profile`), known universities
  (Amity → 75%), goal/theme labels, `parseAttendanceRule`, `firstName`. `useProfile()` in `useStudyData.ts`.
- Onboarding (`src/components/onboarding/`): 5 steps (about you + university + attendance %, field, course &
  year, goal, theme), skippable, validation, name pre-filled from Google, Amity pre-selected. `OnboardingGate`
  shows it until `onboardingDone`.
- Settings page `/settings`: profile form (field-only update), theme buttons (apply instantly), sign out
  (also fixes "no sign-out on phones"), "Run setup again". `ThemeApplier` sets `data-theme` on `<html>`.
- Dashboard: "Hi {name} · date · course" and the field's study tip.
- Phone bottom bar uses short labels (Home, Cards) so 5 tabs fit at 375px.
- `useUserDoc` gained `update(changes)` = `setDoc(..., { merge: true })`.
- Also: `<body suppressHydrationWarning>` (Grammarly attributes), sign-in errors show the Firebase code.
- Verified on emulators: full onboarding incl. invalid attendance, saved profile doc correct, Settings
  validation + save, theme switch + reload, Run setup again (pre-filled) + skip all, field change changes the
  dashboard tip, phone nav fits, no console errors. Lint, type check, build pass.

**Bug found and fixed:** the theme button saved a whole (out-of-date) copy of the profile, undoing a change
saved just before it — a "lost update". Small changes now use merge updates of only their own fields.

**Concepts learned**
- Config-driven design / Open-Closed principle, `Partial<T>`, multi-step forms with a draft, Firestore
  merge updates and the lost-update problem, `data-theme` + CSS variables for theming, hydration warnings
  caused by browser extensions.

### 2026-12-01 — Phase 2A tested on Firebase emulators
**Done**
- Emulator support: `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true` connects to local Auth/Firestore; emulator
  config in `firebase.json`; emulator-only "sign in as test user" (anonymous) button. Recipe in CLAUDE.md.
- Security rules, 10/10 checks passed: own read/write/delete OK; other user read/write/list → 403;
  signed-out → 403; writing `usage` → 403; writing outside `users/` → 403.
- App against emulators: sign-in, import banner (correct counts) → data in Firestore, dashboard from
  Firestore, tasks add/complete/delete, a task written "from another device" appeared live without reload,
  deck + cards + review saved (reps/interval/due), deck delete removed its cards only, timer settings doc
  saved, sign-out → second user sees none of the first user's data. No permission errors in the console.
- Bug fixed: preset buttons saved their `label` into timer settings (spread copied every field).

**Lessons**
- The Claude browser pane opens sign-in pop-ups in the same tab, which breaks `signInWithPopup` there.
- macOS `sed` has no `\b`; use `perl -pi -e` for word-boundary replacements.
- Don't name a non-hook value `useX` — it reads like a React hook (`usingEmulators`).

### 2026-12-01 — Phase 2A: Firebase sign-in and Firestore data (untested against a real project)
**Done**
- Installed `firebase` 13.4 and `firebase-tools` 15.37 (dev).
- `src/lib/firebase.ts` — lazy, browser-only init; Firestore with persistent offline cache shared by tabs.
- Auth: `AuthProvider` + `useAuth` (Google pop-up sign-in), `AuthGate` (setup notice / checking /
  sign-in screen), `AccountMenu` in the desktop sidebar.
- Data: `useUserCollection`, `useUserDoc`, `useStudyData` (tasks, focus sessions, timer settings),
  `useFlashcards` rewritten on Firestore (deck delete = batched delete of deck + its cards).
  Tasks, Focus, Flashcards and Dashboard switched over with loading states; lists now sorted explicitly
  (Firestore doesn't keep insertion order). Running timer stays in localStorage (device-only).
- `ImportLocalData` banner: batch-imports Phase 1 browser data into the account once (copy kept as backup).
- `firestore.rules` + `firebase.json`; `.gitignore` covers Firebase CLI logs.
- Verified: lint, type check, build; in the browser without `.env.local`, every page shows the setup notice
  and there are no errors. Sign-in and Firestore NOT tested yet (needs the user's Firebase project).

**Decisions / lessons**
- Firebase web config is public by design; security = `firestore.rules`.
- Next's dev "instant navigation" check fails if a layout drops a page; `AuthGate` renders pages hidden
  instead. (`export const instant = false` on the root layout wouldn't cover navigation between pages.)
- `useUserCollection` tags its data with uid + collection so a different account never sees stale data.

**Concepts learned**
- React context, async/await + try/catch/finally, Firebase Auth, Firestore documents/collections,
  `onSnapshot` real-time listeners, batched writes, offline cache / latency compensation, security rules,
  `NEXT_PUBLIC_` env vars, bounded generics (`T extends { id: string }`).

### 2026-12-01 — Dashboard (Phase 1 complete)
**Done**
- `src/lib/stats.ts` — focus minutes on a day, study streak (consecutive days with a focus session,
  ending today or yesterday), long date label.
- `src/components/dashboard/Dashboard.tsx` — four stat tiles linking to their pages (tasks for today +
  overdue, focus today, cards due, streak), today's tasks (tick off from the dashboard), decks with due cards.
- Verified with seeded data: all numbers correct, ticking a task updates counts, phone layout, no console errors.
- Lesson: TypeScript keeps a null check's narrowing inside an arrow function created after the check,
  but not inside a hoisted `function` declaration.
- Workflow: user asked to work in bigger chunks (see CLAUDE.md "Pace").

### 2026-12-01 — Flashcards with SM-2
**Done**
- `src/lib/sm2.ts` — SM-2 with Anki-style buttons: Good = 1 day → 6 days → interval × ease; Hard = ×1.2
  (never above Good); Easy ≥ Good + 1 (×1.3); ease from SM-2's formula (Hard −0.14, Good 0, Easy +0.10),
  Again −0.20 and back into today's queue; ease floor 1.3. `nextIntervals` powers the button labels.
- `src/lib/flashcards.ts` — Deck/Card types (Card = own fields & ReviewState), create, isDue, isNew, dueCards.
- `src/hooks/useFlashcards.ts` — all deck/card reads and writes in one place (keys `studyhub.decks`,
  `studyhub.cards`); deleting a deck also deletes its cards. Phase 2 swaps this file to Firestore.
- Pages: `/flashcards` (`DeckList`: create deck, due/new counts) and `/flashcards/[deckId]` (`DeckView`:
  stats, add/edit/delete cards via `CardForm`/`CardRow`, `ReviewSession` with Space + 1–4 shortcuts,
  "Again" re-queues the card, end-of-session summary).
- Tested SM-2 with a throwaway Node script (`node --experimental-strip-types`, no install): 1→6→15 days,
  ease changes, Again reset, ease floor, button order, year rollover, interval labels. All passed.
- Verified: lint, type check, build; in the browser: create deck, validation, add cards, review with keyboard,
  Again re-queue, stored ease/interval/due values match SM-2, edit keeps review history, unknown deck message.

**Decisions / lessons**
- Dynamic route `[deckId]` + Cache Components: the id is only known at request time, so the page wraps
  `DeckView` in `<Suspense>` and `DeckView` reads the id with `use(params)`.
- `npx tsc --noEmit` can fail on `PageProps<"/new/route">` until `npm run build` (or `next dev`) has
  generated route types. Build first, then type check.
- The Claude browser pane, when hidden, didn't reveal streamed Suspense content (React waits for an
  animation frame). Not an app bug; check in a visible tab.
- Quiz mode moved to Phase 5 (AI-generated questions).

**Concepts learned**
- SM-2 spaced repetition; intersection types (`A & B`); dynamic routes and `use(promise)`; Suspense
  boundaries; destructuring (`const [, ...rest] = queue`); lazy `useState(() => …)`; keyboard shortcuts with
  `useEffectEvent`; keeping data access in one hook so the storage can change later.

### 2026-12-01 — Focus timer
**Done**
- `src/lib/timer.ts` — phases (focus / short break / long break every 4th session), start, pause,
  switch phase, next phase, minutes focused, clock formatting. Timer stores `endsAt` (a timestamp) and
  computes time left, so it never drifts in background tabs and survives reloads.
- `src/lib/sound.ts` — two-note chime made with the Web Audio API (no sound files).
- `src/components/focus/` — `FocusTimer` (state, ticking, buttons, task picker, tab-title countdown),
  `TimerRing` (SVG progress ring), `TimerSettingsPanel` (25/5, 50/10, custom with validation, chime toggle),
  `TodaySessions` (today's log and total).
- Storage keys: `studyhub.timer`, `studyhub.timerSettings`, `studyhub.focusSessions`.
- Behaviour: focus ends → session logged + break starts by itself; break ends → focus waits for Start;
  "Finish early" logs the minutes done; Reset restarts the phase.
- Verified: lint, type check, build; in the browser: start/pause/resume, tab title, timer keeps running
  while on another page, phase end logs session and auto-starts break, skip break, presets, custom-length
  validation, long break after the 4th session, no console errors.

**Decisions / lessons**
- `useEffectEvent` (React 19.2+) lets the interval read the latest state without restarting every tick.
- The React lint rule `react-hooks/purity` blocks impure calls like `Date.now()` where it thinks render
  happens; `switchPhase` takes `startAt: number | null` so idle switches don't need the time at all.

**Concepts learned**
- Timestamps vs counters for timers; `setInterval` + cleanup; `useEffectEvent`; SVG stroke-dash trick
  for progress rings; Web Audio basics; `reduce()` for totals.

### 2026-12-01 — Tasks module
**Done**
- `src/hooks/useLocalStorage.ts` — generic hook that saves any value in localStorage, built on
  `useSyncExternalStore` (no hydration mismatch; updates all components and other tabs).
- `src/hooks/useToday.ts` — today's date in the user's time zone; `null` on the server; re-checks every minute.
- `src/lib/dates.ts` — local "YYYY-MM-DD" date keys (not `toISOString`, which is UTC and would be wrong
  for 5.5 h every night in India), `addDays`, friendly labels (Today / Tomorrow / 28 Nov).
- `src/lib/tasks.ts` — Task types; create, filter (Today incl. overdue / This week / Overdue / All / Done),
  sort (due date, then priority), complete (repeating tasks move to their next date and reset subtasks), reopen.
- `src/components/tasks/` — `TaskList` (state + filter chips with counts), `AddTaskForm` (validation, more
  options for subject/repeat), `TaskItem` (checkbox, details line, priority pill, subtasks, delete with confirm).
- Verified: lint, type check, build pass; in the browser: validation, add, overdue label, sort order, repeat
  (daily task moved forward), subtasks, Done filter, data survives reload, no console errors.

**Decisions / lessons**
- Next.js (Cache Components) refuses to build when `new Date()` runs during prerender in a client component —
  "today" must come from the browser, hence `useToday`.
- Storage keys are namespaced: `studyhub.tasks`. Phase 2 will move this data to Firestore.

**Concepts learned**
- Generics (`useLocalStorage<T>`), union types, `Pick<>`, spread `{ ...task }` and immutable updates,
  controlled form inputs, `useSyncExternalStore` / Observer pattern, hydration, local time vs UTC.

### 2026-12-01 — Planning + Phase 1 start
**Done**
- Full planning: features, stack, 7 fields + profile system, themes, AI + MCP design, Firestore data model,
  mockups of all 11 screens → `PLAN.md`.
- Created `~/study-hub`, `git init` (branch `main`).
- Scaffolded Next.js 16.4.6 + React 19.3 + TypeScript + Tailwind 4 + ESLint (`create-next-app`, `--disable-git`).
- Design tokens in `src/app/globals.css` (Minimal theme, light + dark, `data-theme` hook for a manual switch later).
- Layout: `Sidebar` (client component, highlights active page; bottom bar on phones), `PageHeader`,
  nav items as data in `src/config/navigation.ts`.
- Placeholder pages: Dashboard, Tasks, Focus, Flashcards.
- Verified: lint, type check and production build pass; checked desktop, phone and dark mode in the browser;
  no console errors.
- Added project `CLAUDE.md` and this file.

**Decisions**
- Attendance minimum is customisable (university default + per-subject override), not hard-coded 75%.
- Immersive themes (Forest, Rain, Game) via design tokens + theme packs; Minimal ships first.
- In-app AI (Gemini first) **and** MCP connector, both using one shared "study actions" layer.
- No Amizone scraping in v1.
- Sidebar wrapped in `<Suspense>` because Cache Components requires it for `usePathname` on dynamic routes.

**Concepts learned**
- Design tokens / CSS variables; Tailwind `@theme inline`.
- Server vs client components (`"use client"`), file-based routing, the root layout, `@/` import alias.
