# The Margin: resume and interview notes

Replace the [brackets] with real numbers once you have them. Never claim a number you can't show.

## Resume entry

**The Margin** — all-in-one study app · Next.js, TypeScript, Firebase, Gemini, three.js · [the-margin.web.app](https://the-margin.web.app) · [GitHub](https://github.com/prxchi07/the-margin)

- Built and deployed a full-stack study app (tasks, spaced-repetition flashcards, attendance, grades, syllabus
  tracking) that configures itself for 7 fields of study from config files; used by [N] students.
- Added AI features with server-side guards: syllabus and timetable import from PDFs/photos with validated output and
  user review, and an assistant that answers from the user's own notes using BM25 retrieval with cited sources.
- Secured multi-user data with Firestore/Storage security rules, token-verified API routes, per-user and guest rate
  limits, file-signature checks and a 30-day restorable trash; 204 unit tests and 17 Playwright journeys run in
  GitHub Actions CI.

Short version (one line, for a crowded resume):
- Full-stack study app (Next.js, Firebase, Gemini) with SM-2 flashcards, attendance/grade maths, AI syllabus import
  and RAG assistant; security rules, rate limits, 200+ tests and CI; live with [N] users.

## 30-second pitch

"I kept my attendance, tasks, flashcards and syllabus in four different places, and none of them knew my DBMS exam was
in six days. So I built The Margin: one app that knows your subjects and writes a front page each morning about what
matters most. It's Next.js and Firebase, live on Firebase App Hosting. The parts I'm proudest of are that it sets
itself up per field from config files, and that all the important logic (spaced repetition, attendance maths, the
revision planner, search for the AI) is pure functions with unit tests."

## Questions to expect (and where the answer is)

| Question | Where to look |
|---|---|
| How does spaced repetition decide when a card comes back? | `src/lib/sm2.ts` + its test |
| How do you stop one user reading another's data? | `firestore.rules`, `storage.rules`, `src/lib/server/verifyUser.ts` |
| How does the AI answer from the user's notes? What is RAG / BM25? | `src/lib/retrieval.ts`, `src/lib/studyContext.ts`, `/api/ai/chat` |
| What if the AI returns bad JSON or nonsense? | `src/lib/syllabusImport.ts` (`cleanExtraction`): validate, then the user reviews |
| How do you stop someone using up your AI budget? | `src/lib/server/rateLimit.ts`, `src/lib/aiLimits.ts` |
| How is "delete" made safe? Why copy before delete? | `src/lib/trash.ts`, `src/lib/trashStore.ts` |
| What is MCP, and how do you stop an AI misusing it? | `src/app/api/mcp/route.ts`, `src/lib/server/mcp/tools.ts`: hashed tokens, checked arguments, no delete tools, a daily limit, and it never guesses between two matches |
| Why Firestore and not SQL? What are its limits? | Documents per user, offline cache, live updates; no joins, so data is shaped per screen |
| How would it scale to 10,000 users? | Firestore and Cloud Run scale on their own; rate limits move to Firestore (done); costs are the real limit |
| What was the hardest bug? | Pick one from `PROGRESS.md` you can explain fully (e.g. the hydration error #418, or the 60-second Hosting limit that broke streaming) |
| What would you do differently? | Your honest answer. Good ones: write the security rules tests first; fewer features, more users earlier |

Before an interview, re-read `OWNER_GUIDE.md` §7 and open each file above once.
