# The Margin (formerly StudyHub) — project instructions

@AGENTS.md

## Start of every session
1. Read `PLAN.md` (the full plan and all decisions) and `PROGRESS.md` (what's done, what's next).
2. Continue from "Next steps" in `PROGRESS.md` unless I say otherwise.
3. When a decision changes, update `PLAN.md`. After each working step, update `PROGRESS.md`.

## What this is
An all-in-one study app (tasks, focus timer, flashcards with SM-2, attendance, syllabus, trackers, AI) that
sets itself up per field of study. Built in 7 phases — see `PLAN.md` §9. Owner is a 2nd-year B.Tech CSE (AIML)
student learning as we go, so code must stay readable and explainable line by line.

## Stack (check versions in package.json)
- Next.js 16 (App Router, `src/` dir, Cache Components + Partial Prefetching on in `next.config.ts`),
  React 19, TypeScript (strict), Tailwind CSS 4 (configured in CSS, no tailwind.config file).
- This Next.js is newer than most training data: read `node_modules/next/dist/docs/` before using an API.
- Firebase web SDK (Auth with Google sign-in, Firestore with offline cache). `firebase-tools` CLI and
  `vitest` are dev dependencies. `firebase-admin` (server only) for connector tokens and the MCP tools.
- All 7 phases are built (see PROGRESS.md "For you" for what only the user can do: real AI test,
  Admin credentials, deploy).

## Commands
- `npm run dev` — dev server on http://localhost:3000
- `npm run lint` — ESLint
- `npx tsc --noEmit` — type check
- `npm test` — Vitest unit tests (`src/lib/__tests__/*.test.ts`, pure logic only)
- `npm run test:e2e` — Playwright (`e2e/`), against the emulator build on port 3001 (export the emulator env
  vars from the recipe below first; it starts `next start -p 3001` itself). CI: `.github/workflows/ci.yml`.
- `npm run build` — production build
Verify with lint + type check + tests + build, and check the page in the browser, before saying something works.

## Project structure
- `src/app/` — routes. A folder with `page.tsx` is a URL (`src/app/tasks/page.tsx` → `/tasks`).
  `layout.tsx` wraps every page (sidebar lives there).
- `src/components/` — reusable UI pieces (Sidebar, PageHeader, …).
- `src/config/` — data that drives the UI: `navigation.ts` (label + shortLabel for the phone bar),
  `fields.ts` (field profiles — read `fieldProfiles[profile.field]` instead of hard-coding per-field text).
- Profile: `useProfile()` → `profile` (`users/{uid}/settings/profile`), `saveProfile` (whole doc) and
  `updateProfile(changes)` (merge). Use `updateProfile` for small independent changes to avoid lost updates.
  `profile.attendanceRule` is a percent (75), not a fraction.
- `src/hooks/` — React hooks. User data lives in **Firestore** under `users/{uid}/…`:
  `useUserCollection<T>(name)` (live list, `save`/`remove`), `useUserDoc<T>(name, fallback)` (settings doc),
  named wrappers in `useStudyData.ts` (`useTasks`, `useFocusSessions`, `useTimerSettings`) and
  `useFlashcards.ts`. Components use the named hooks, never Firestore paths directly.
  Phase 3: `useSubjects` (`addSubject` = save, `updateSubject(id, changes)` = merge — NEVER save a whole
  subject, it would overwrite the attendance counters), `useTimetable`, `useAttendanceRecords`, and
  `useAttendanceActions` (record + counter changes in one batch using `increment()`).
  `useChainedEdits(value)` — use it for any edit computed from a value shown on screen (lists inside a
  document, task fields) so quick successive edits don't lose each other.
  `useLocalStorage<T>` is now only for device-only state (the running timer, import flag).
  `useToday()` gives the user's date (null on the server — render a placeholder). Every data hook has
  `loading`; show a placeholder until it's false.
- `src/lib/firebase.ts` — lazy Firebase init (browser only) from `NEXT_PUBLIC_FIREBASE_*` in `.env.local`.
  `src/components/auth/` — `AuthProvider`/`useAuth`, `AuthGate` (always renders the page, hidden until signed
  in — Next's dev validation needs every page rendered), `AccountMenu`, `ImportLocalData`.
- `src/lib/server/` — server-only code (`import "server-only"`): `verifyUser` (checks the Firebase ID token
  via Identity Toolkit `accounts:lookup`, emulator-aware), `rateLimit` (in-memory daily cap per user,
  `AI_DAILY_LIMIT`, default 10 — resets on restart; move to Firestore `usage` + Admin SDK when deploying),
  `gemini.ts` (plain `fetch` to Gemini `generateContent`, JSON mode; `GEMINI_API_KEY`, `GEMINI_MODEL`
  default `gemini-3.5-flash-lite`; in emulator mode without a key it returns a SAMPLE answer for testing).
- `src/lib/server/ai/` — `providers.ts` (AIProvider interface: Gemini, OpenRouter, Sample for emulator tests;
  `getProvider`, `parseJsonAnswer`, `AiError`), `guard.ts` (`authorizeAi`, `fail`, `readJsonBody`),
  `syllabus.ts` (import prompt). Routes: `/api/ai/status|flashcards|chat`. Pure helpers: `src/lib/aiFlashcards.ts`,
  `aiChat.ts`, `retrieval.ts` (BM25), `studyContext.ts` (subjects/notes/readings → searchable docs), `aiClient.ts`.
- MCP: `src/app/api/mcp/route.ts` (JSON-RPC; spec 2026-07-28 + 2025 `initialize`), tools in
  `src/lib/server/mcp/tools.ts` (read, create, and two undoable changes: task done, topic ticked; never delete; args validated), data in `src/lib/server/studyActions.ts`,
  tokens in `src/lib/server/connectorTokens.ts` + `/api/connector/tokens`. Admin SDK in `src/lib/server/admin.ts`
  bypasses rules: ALWAYS scope to the verified uid. Needs `gcloud auth application-default login` locally
  against the real project; emulators need nothing.
  Pure MCP logic (matching names without guessing, grade report, Markdown → page blocks) in `src/lib/connector.ts` (tested);
  300 tool calls per person per day in `connectorLimit.ts` (`CONNECTOR_DAILY_LIMIT`). claude.ai connects with a request header (no OAuth needed).
- Building blocks: types/logic `src/lib/blocks.ts`, hooks `useNotes/usePractice/useBoard/useReadings/useLogbook`,
  pages `/notes /practice /board /readings /logbook`, `/stats`, `/assistant`. Field profile `blocks` decides the
  sidebar (`navItemsFor`). Themes: tokens in globals.css, extras (words, timer visual, backdrop) in
  `src/config/themes.ts`. Shared UI: `src/components/ui/styles.ts`, `SubjectSelect`.
- `src/app/api/import-syllabus/route.ts` — POST route: auth → file checks → quota → Gemini → `cleanExtraction`.
  `src/lib/syllabusImport.ts` cleans/validates AI output (never trust AI JSON). UI: `SyllabusImport` on the
  Subjects page with a review step; nothing is saved without the user confirming.
- Secrets: `GEMINI_API_KEY` must NOT have the `NEXT_PUBLIC_` prefix (that would ship it to browsers).
- `firestore.rules` — security rules (owner-only; `usage` read-only). Deploy:
  `npx firebase deploy --only firestore:rules --project <project-id>` (user must `npx firebase login` first).
- `src/lib/` — plain logic with no UI (dates, tasks, later SM-2 and attendance maths). Keep these pure and testable.
  Dates are local "YYYY-MM-DD" keys from `src/lib/dates.ts`; never use `toISOString()` for a day.
- Don't call `new Date()` during render in client components: Next.js fails the build. Use `useToday()` or
  read the time inside event handlers.
- Imports use `@/` for `src/` (e.g. `@/components/Sidebar`).

## Pace
- Work in bigger chunks: build a whole phase step or several related features per turn, verify everything
  (lint, type check, build, browser), then report once with a single summary and one commit question.
  Still ask before installs, config changes, commits and anything that costs money.

## Newer features (map)
- Grades `src/lib/grades.ts` + /grades (assessments on `subject.assessments`, settings doc `grades`).
- Calendar /calendar + planner `src/lib/planner.ts`; settings doc `calendar` {holidays, planPerDay}.
- Reminders `src/lib/reminders.ts`, front page "Mark today's classes", `ClassReminders` (device setting).
- Sharing `src/lib/share.ts`, `useShares`, top-level `shares/{code}` (see rules), /share.
- Demo `src/lib/demoData.ts`, DemoSeeder/DemoBanner; account delete `/api/account`; export in Settings.
- AI: `generateStream` on providers; chat route streams (line 1 JSON, then text; `CHAT_ERROR_MARK`);
  saved chats `chats`; timetable import `/api/import-timetable`; shared upload checks `ai/upload.ts`.
- Deploy safety: `rateLimit.ts` (Firestore `usage`), `appCheck.ts` + `apiHeaders()` in firebase.ts (use it
  for EVERY call to our API routes), PWA `manifest.ts`, `icon.tsx`, `public/sw.js`.
- Uploads: `src/lib/fileSignature.ts` (magic bytes), `ai/upload.ts` (Word text via mammoth), photos shrunk in
  the browser (`shrinkImage.ts`). Imports run in an app-wide store (`src/lib/importJobs.ts`) + `ImportStatus`
  note, so they survive page changes. Gemini falls back across models (`GEMINI_FALLBACK_MODELS`) with a time limit.
- Note attachments: Firebase Storage `users/{uid}/notes/{noteId}/…` (`storage.rules`, `noteAttachments.ts`,
  `NoteAttachments.tsx`, `/api/extract-text`); attachment text is part of `noteText()` (search + assistant).
- Weekly `src/lib/weekly.ts` + /weekly; quick bar `CommandPalette` (Ctrl+K); error pages + `/api/client-error`.

## Menu and side tools (keep them small)
- Menu = 5 SECTIONS with tabs (`config/navigation.ts`: `sectionsFor`, `SectionTabs`, `useSections` remembers the last
  tab per device). A new page becomes a TAB of a section, never a new menu line (a test checks for 5).
- Right side = notepad tab + 3 icons (`components/side/SideTools.tsx`, in the layout so panels survive page changes).
  The owner wants it to stay this small. Settings, Progress, Import, All pages = the menu under the user's name.
- Notepad is a window onto ordinary pages (`Editor` with `compact`). Logbook is retired: `/logbook` only for old entries;
  the "… log" page starter (table with `total`) replaces it.

## Syllabus import
- `src/lib/syllabusMatch.ts` (pure, tested): `matchSubject` (code → name → abbreviation → ask), `mergeSyllabus` (adds only
  what's missing, keeps ids and ticks), `importChanges` (fills blank code/credits only). Never merges without review.
- `SyllabusImport` is used on /subjects (works out the subject) and inside a subject (`into`); the running job carries
  `targetId` so it shows and is reviewed in the right place.

## Semesters (archive, never delete)
- `src/lib/semesters.ts` (tested), settings doc `semesters` {current, list}. `subject.semesterId` (missing = `sem-1`);
  `task.archivedIn`, `deck.archivedIn`. `useSubjects()` → `subjects` = CURRENT semester, `allSubjects` = every semester:
  use `allSubjects` only to show names of older things (notes, pages, logs) and in the archive. `useTimetable`, `useTasks`,
  `useFlashcards` filter too; the MCP server filters in `studyActions.ts`. A new reader of subjects must use these hooks.
- Flow: `/semesters` (`NewSemesterFlow`, `useSemesterActions`): label first, switch `current` last; SGPA → grades.pastSemesters
  under the semester's id (so it's never counted twice; Reopen removes it).

## Trash, feedback, privacy
- Deleting = `moveToTrash` (`src/lib/trash.ts` rules, `trashStore.ts`): `useUserCollection.remove` does it; anything that deletes
  several documents calls it with all of them so Restore brings them back together. Copy first, then delete. Files go only when
  the trash is emptied or after 30 days. NOT covered: single attachments, attendance marks, syllabus units/topics, page blocks.
- Feedback: `/api/feedback` → `feedback` collection (owner reads it in the Firebase console).
- `public/privacy.html` must stay TRUE: update it whenever what's stored or sent to an AI changes.
- Upload routes use `withCors` + `streamFetch` too. Security headers are in `next.config.ts`.

## Demo clean-up (deletes accounts: be careful)
- Rules in `src/lib/demoCleanup.ts` (tested; doubtful = keep). `demoSweep.ts` runs from `/api/version`, at most every 10 min,
  and re-checks the account right before deleting. `DemoPresence` reports "seen"/"end" to `/api/demo` (`demoVisits/{uid}`).
- Signing out of a demo deletes it at once (`AuthProvider.signOutUser`).

## Two addresses (live)
- People use the-margin.web.app (Hosting rewrite: buffers answers, 60 s limit). Streaming calls go straight to the hosted.app
  address with `streamFetch` + `CHAT_ALLOWED_ORIGINS` (`src/lib/cors.ts`, exact match only). New address = update both in
  `apphosting.yaml`. Any new streaming route needs the same two pieces.

## Automatic updates
- `next.config.ts` bakes one `NEXT_PUBLIC_BUILD_ID` per build; `/api/version` reports the server's; `UpdateWatcher` +
  `src/lib/appUpdate.ts` (rules, tested) reload idle tabs, update on the next link click, or show a note.
- Anything a reload would lose must carry `data-no-reload` (or be an import/upload/dialog/open panel). Add it to new features.

## Pages and dictation
- Pages: `users/{uid}/pages` (`src/lib/pages.ts` pure + tested, `components/pages/`, starters `config/pageStarters.ts`).
  Files reuse `attachFile(…, { collection: "pages", id })` in the existing `notes/{id}` Storage folder (no rules change).
  Never clear the editor's draft on save: it shows until the stored `updatedAt` catches up (`newest()` in PageEditor).
  Firestore rejects nested arrays and `undefined`: table rows are `{ cells }` objects, optional fields are left out.
- Subject page tab "Pages & files" (`SubjectPages`, `?tab=pages`); `/notes?open=<id>`; pages reach search, AI and MCP.
- Dictation: `VoiceTextarea` for any long text box, or `MicButton` (`src/lib/speech.ts`, browser Web Speech API).
- `useAuth()` answers "still checking" until the component has hydrated (`useHydrated`): keeps React #418 away.

## Mood and pet
- Mood: `users/{uid}/moods/{date}`, `src/lib/mood.ts`, options `config/moods.ts`. PRIVATE: never add it to
  studyContext, MCP or any AI prompt (a test checks this). Patterns need 5+ days per side; never claim causes.
- Pet: `settings/pet`, rules + poses `src/lib/pet.ts` (pure, tested), animals described in `config/pets.ts`, model
  `components/pet/PetModel.tsx` (joints found by name). It only gains: no hunger, guilt or loss, ever.
  `celebrate()` earns treats (daily limits). Corner pet = lite detail + 6–24 fps; re-measure under load if changed.

## Field skins, themes and motion
- `useLook()` (`src/lib/look.ts`) is the ONLY way components read field names and visuals. It layers field
  (`fields.ts` + `fieldSkins.ts`) → branch (`src/config/branches.ts`, only what differs) → `profile.look`
  (own choices, null = from field; LookBuilder in Settings). Never special-case a field or branch in components.
- New block = add it to the union in `fieldSkins.ts` and its label in `lookOptions.ts` (TypeScript insists).
- Colours: `--field-1/2/3` per `[data-palette]` in globals.css (works on any element); text uses `--field-ink-N`.
- 3D: `src/components/scene3d/` (FieldHero lazy-loads FieldScene; 14 scenes; helpers in kit.tsx). Scenes draw
  `SceneData` (`src/lib/sceneData.ts`, pure + tested) and `sceneCaption` says in words what they show: keep both true.
  Performance: 30 fps `Ticker`, and `<Copies>` (instancing) for repeated shapes; don't add dozens of meshes.
  To compare cost, time a click with 4 browsers in parallel; browser fps does NOT show it.
  Keep three.js off other pages (Settings loads it only when the preview is opened).
- `celebrate()` (`src/lib/celebrate.ts`) triggers CelebrationLayer + scene sparks. Empty lists use `EmptyState`.
- Themes = `src/config/themes.ts` registry + a token block in globals.css (+ optional backdrop CSS). Timer order:
  your choice → theme → field.
- Motion: `app/template.tsx` ViewTransition (links need `transitionTypes={["nav-page"]}`), `tilt-card` class
  (TiltLayer), `.reveal` with `--i`. All respect prefers-reduced-motion.

## Design system ("The Margin": newspaper on notebook paper)
- Fonts (next/font in `layout.tsx`): `font-display` Instrument Serif (headlines, big numbers), `font-hand` Caveat
  (margin notes), body Space Grotesk. Tokens add `ink`, `rule`, `margin`, `highlight`, `sticky`, `on-accent`
  (use `text-on-accent` on accent buttons, never `text-white`).
- CSS helpers in globals.css: `.kicker` (small caps label), `.ruled`, `.highlight`, `.stamp`, `.sticky-note`,
  `.index-card`, `.flip`. Components in `src/components/ui/journal.tsx` (Kicker, HandNote, BigFigure, Stamp,
  StickyNote, Column, tiltFor) and `styles.ts` (inputs, buttons, paper cards, newspaper tabs).
- `PageHeader` = newspaper section header. Section labels inside cards: `kicker mb-3 border-b border-ink pb-1`.
- Icons: `lucide-react`, set per page in `src/config/navigation.ts`. Front-page headline rules: `src/lib/frontPage.ts`.
- Folder/package name stays `study-hub`; the Firebase project ids stay `studyhub-9a7c9` / `demo-studyhub`.

## Conventions
- **Design tokens only.** Colours/radii come from CSS variables in `src/app/globals.css`, used through
  Tailwind classes like `bg-surface`, `text-text-muted`, `border-border`, `bg-accent-soft`, `rounded-card`,
  `rounded-control`. Never hard-code hex colours in components — themes depend on this.
- Add `"use client"` only to components that need state, event handlers or browser APIs.
- Readable code: meaningful names, no clever one-liners, short comments that explain *why*.
- No new npm packages without asking first (say what and why).
- Ask before commits, pushes, deleting files, and config changes (package.json scripts, tsconfig,
  next.config, .env).
- Never commit secrets; `.env*` is gitignored.

## Testing against Firebase emulators (no real project needed)
1. `npx firebase emulators:start --only auth,firestore,storage --project demo-studyhub` (background; Auth 9099,
   Firestore 8080, Storage 9199; data is in memory and disappears when stopped).
2. Build + serve on another port so the normal dev server on 3000 keeps running:
   `NEXT_PUBLIC_FIREBASE_API_KEY=fake-api-key NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=demo-studyhub.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-studyhub NEXT_PUBLIC_FIREBASE_APP_ID=demo-app
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=demo-studyhub.appspot.com NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true GEMINI_API_KEY=
   npm run build && npx next start -p 3001`
   (Any NEXT_PUBLIC_ value NOT given here is read from .env.local — e.g. the REAL bucket name — so always pass
   all of them; a bucket mismatch made the emulator tests look at the wrong bucket once.)
3. In the app, use "Emulator: sign in as test user" (the Claude browser pane can't do sign-in pop-ups).
   Guest accounts are auto-filled with the DEMO semester (`src/lib/demoData.ts`, dates relative to today).
   Close old browser tabs from a previous emulator run first (they share the offline cache and break access).
4. Inspect data with the REST API and the emulator-only admin token `Authorization: Bearer owner`:
   `curl 'http://127.0.0.1:8080/v1/projects/demo-studyhub/databases/(default)/documents/users/<uid>/tasks' -H 'Authorization: Bearer owner'`
5. Rules: create users via `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`
   and use their `idToken` as `Authorization: Bearer <idToken>`.
6. Afterwards: stop 3001 and the emulators, then run a normal `npm run build` (the emulator build replaces `.next`).

## Known quirks
- zsh: write `${var}:text`, never `$var:text` (a colon after a variable is a modifier and mangles URLs).
- Never `pkill next-server`: it kills the user's dev server on 3000. Kill by port (`lsof -ti tcp:3001`).
- Text in a field colour must use `--field-ink-N`; new themes must pass `contrast.test.ts`.
- After adding a new route, run `npm run build` before `npx tsc --noEmit` (route types like
  `PageProps<"/flashcards/[deckId]">` are generated by the build/dev server).
- Dynamic routes (`[id]` folders) must read params inside `<Suspense>` (Cache Components). Client
  components read them with `use(params)`.
- If the Claude browser pane is hidden, streamed Suspense content may not appear (React waits for an
  animation frame). Check in a visible tab before calling it a bug.
- The Claude preview tool may look for `.claude/launch.json` in an old folder. If `preview_start` fails,
  run `npm run dev` in the background and open http://localhost:3000 by URL.
- `next dev` re-adds its block to `AGENTS.md`; keep that file committed.
- If a `globals.css` change doesn't appear after `npm run build` (dev server on 3000 shares `.next`), delete
  `.next/cache` and build again. Don't rebuild `.next` under a running `next start` (mixed builds → React #418).
- npm 10.9.3 crashes ("edgesOut") on Vitest's optional browser peers; installing Vitest needed
  `--legacy-peer-deps`. Plain `npm install` works.
- Emulator build: also pass `GEMINI_API_KEY=` (empty) so the AI routes use the sample answers, not real quota.
- A long-running `next dev` can keep an old compiled copy of a file after big edits ("Element type is invalid … undefined"
  for something that IS exported): stop it, delete `.next/dev`, start again. After large changes, also open the new UI in
  dev mode; production checks can't see this.
