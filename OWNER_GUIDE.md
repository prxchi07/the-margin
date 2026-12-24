# Owner's guide: running The Margin without a coding assistant

Written 4 December 2026. Live at https://the-margin.web.app · code at github.com/prxchi07/the-margin.
Everything below works with a terminal and a browser. No paid tools needed.

---

## 1. Money: what can cost, and how to stop it

| What | Costs when | Where to look |
|---|---|---|
| App Hosting (the server) | Lots of visitors. Scales to zero when idle, max 2 copies | Google Cloud → Billing → Reports |
| Firestore and Storage | Lots of data or reads | Same |
| Gemini AI | Every AI request (limited per person: 30/day, demo 3/day, all demos 60/day) | Google AI Studio → usage |
| Cloud Build | Each deploy (~a few minutes) | Same |

- Budget alert: 100 rupees a month on `studyhub-9a7c9`. It **emails you; it does not stop spending.**
- **Check Billing → Reports once a month.**
- **Emergency stop** (site goes offline, data kept): Firebase console → App Hosting → `the-margin` → delete the backend.
  To come back: run `npx firebase init apphosting` again, then deploy.
- **Turn the AI off without redeploying anything:** delete or disable the Gemini key in Google AI Studio.
  The rest of the app keeps working; AI features show an error message instead of an answer.

## 2. Everyday commands (run inside the project: `cd ~/study-hub`)

| Do this | Command |
|---|---|
| Run it on your laptop | `npm run dev` → http://localhost:3000 |
| Check everything before publishing | `npm run lint && npx tsc --noEmit && npm test && npm run build` |
| Publish to the live site | `npx firebase deploy --only apphosting:the-margin --project studyhub-9a7c9` |
| Save your work | `git add -A && git commit -m "what changed"` then `git push` |
| See what changed | `git status` and `git diff` |
| Undo uncommitted changes to one file | `git restore path/to/file` |

Rules that kept this project safe:
1. **Commit before you (or any AI) change things.** Then a bad change is one `git restore .` away.
2. **Run the check line above before every deploy.** If any part fails, don't deploy.
3. **Never share or commit `.env.local`.** It holds the Gemini key. Never paste it into any AI chat.

## 3. Settings you can change without touching code

They live in `apphosting.yaml`. Change the value, commit, then deploy.

| Setting | What it does |
|---|---|
| `AI_DAILY_LIMIT` | AI requests per signed-in person per day (30) |
| `AI_GUEST_DAILY_LIMIT` / `AI_ALL_GUESTS_DAILY_LIMIT` | Demo limits (3 each, 60 together) |
| `CONNECTOR_DAILY_LIMIT` | Requests per person per day from connected AI apps (300 if not set) |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS` | Which Gemini models are used. **If AI suddenly stops working, Google may have retired a model:** add `GEMINI_MODEL` with a current name from AI Studio and deploy |
| `APP_TIMEZONE` | Asia/Kolkata |

The Gemini key itself is in Secret Manager. To replace it (for example if it leaked):
`npx firebase apphosting:secrets:set gemini-api-key --project studyhub-9a7c9`, then deploy. Then delete the old key in AI Studio.

## 4. When something breaks

| You see | Likely cause | Fix |
|---|---|---|
| "X is not a function" / "Element type is invalid" in dev, for something that exists | The dev server kept an old copy | Stop it (Ctrl+C), `rm -rf .next/dev`, `npm run dev` |
| A CSS change doesn't show after `npm run build` | Old cache | `rm -rf .next/cache` and build again |
| The deploy fails | Build error on Google's side | Run `npm run build` locally; fix what it says first |
| GitHub shows a red ✗ on a push | A check failed | Open the Actions tab → the failed step tells you which |
| Google sign-in fails on a new address | Domain not allowed | Firebase → Authentication → Settings → Authorized domains |
| AI says the limit is reached | Daily limit | Waits until tomorrow, or raise it (section 3) |
| AI fails for everyone | Model retired, key revoked, or Google overloaded | Try AI Studio directly; see section 3 |
| A user wants their data deleted | Right to deletion | They can do it: Settings → Your data → Delete my account |

Server logs (errors from the live app): Google Cloud console → Logging, or
`gcloud logging read 'resource.labels.service_name="the-margin"' --project studyhub-9a7c9 --freshness=1d --limit 20`

Testing without touching real data: the Firebase emulators. Steps are in `CLAUDE.md` → "Testing against Firebase emulators".

## 5. Keeping it healthy (every month or two)

- `npm outdated` shows newer packages. **Small updates** (the middle or last number) are usually safe:
  update one, run the check line, commit. **Big ones** (first number, e.g. Next 16 → 17) can break things: read their upgrade guide first.
- **Node 22 support ends in April 2027.** Before then, move to Node 24: in `apphosting.yaml`/Firebase choose `nodejs24`,
  update your laptop's Node, run the checks.
- `npm audit` lists security warnings. The current 4 "high" ones are in Firebase's gRPC server code, which this app doesn't
  run; **don't** run `npm audit fix --force` (it would downgrade Firebase).
- Read the `feedback` collection in the Firebase console → Firestore.
- Look at Authentication → Users now and then. Demo accounts clean themselves up; real ones you never delete by hand.

## 6. Using a free AI (Claude free, or another) on this project

Free plans have small limits and usually can't edit files on your laptop, so:
1. **Give it context first:** paste `CLAUDE.md` (the project map), then only the one or two files involved.
2. **Ask for one small change at a time**, and ask it to explain each line.
3. **You paste the change in**, run the check line, and look at the app.
4. Never paste `.env.local`, keys, tokens or other people's data.
5. If its answer uses an API that doesn't exist in our versions (Next.js 16, React 19, Firebase 13), the docs win:
   `node_modules/next/dist/docs/` has the real Next.js docs.

Good free alternatives to check: GitHub's Student Developer Pack (has included free tools such as GitHub Copilot; check what it
offers now), and the free tiers of other assistants. Offers change, so read the current terms.

## 7. Understanding your own code (do this before interviews)

Read in this order, one file a day. Each has comments explaining why.
1. `src/config/navigation.ts`, `src/config/fields.ts`: how the app is shaped by config.
2. `src/hooks/useUserCollection.ts`, `src/hooks/useStudyData.ts`: how data is read and saved (Firestore).
3. `src/lib/tasks.ts`, `src/lib/attendance.ts`, `src/lib/sm2.ts`: pure logic + their tests in `src/lib/__tests__/`.
4. `src/app/api/ai/chat/route.ts`, `src/lib/retrieval.ts`: an API route and RAG.
5. `src/lib/server/rateLimit.ts`, `src/lib/server/verifyUser.ts`: security on the server.
6. `firestore.rules`, `storage.rules`: who may read what.
7. `src/lib/trash.ts`, `src/lib/semesters.ts`: design decisions you can talk about.

For each file, try to answer: what does it do, why is it written this way, what would break if I changed X?

## 8. Where things are

- Plans and history: `PLAN.md`, `PROGRESS.md` (newest at the top), `CLAUDE.md` (map of the code and known quirks).
- Firebase project: `studyhub-9a7c9` (Blaze plan, card on file).
- Accounts: GitHub `prxchi07`; Google account that owns the Firebase project.
- Short link `the-margin.web.app` → server `the-margin--studyhub-9a7c9.us-central1.hosted.app` (rewrite).
- Not set up yet: scheduled backups, App Check, push reminders. "Download my data" in Settings is a manual backup.
