# ttgen — RUN (single autonomous run)

You are Claude Code. Build the whole ttgen project in this folder in ONE run, without stopping to ask for permission or confirmation. The owner may be asleep. Follow this file exactly.

Read first, in this order: `planning.md` (spec + decisions), `ui.md` (what is on each page), `build.md` (steps and rules), `UI_AND_FEATURES.md` (v1 behaviour), `status.md`, then every file in `lib/`.

## 0. Ground rules

- Working folder = the folder this file is in. Keep the existing `.md` files and `lib/` where they are. The Next.js app lives in this same folder (package.json at the root, `@/lib/...` alias).
- Windows machine: use cross-platform commands (npm, node, git, gh, vercel). No bash-only syntax. Use `node -e` or small `.mjs` scripts for file work if needed.
- Do not ask the owner questions after Checkpoint 0. Decide sensibly, and write each decision under "Decisions" in `checkpoint.md`.
- Never commit secrets. `.env.local` and `.env*` stay in `.gitignore`. Never write secret values into `checkpoint.md` or any log.
- Only touch files inside this folder. No destructive commands outside it.
- Do not use a UI library. Plain white background, black text, black buttons (see `ui.md`).
- If a checkpoint fails after 3 honest attempts, mark it `BLOCKED` in `checkpoint.md` with the exact error and what you tried, then continue with the next checkpoint that does not depend on it.
- After every checkpoint: run `npx tsc --noEmit` and `npm run build`; fix errors before marking the checkpoint done.

## 1. Checkpoint protocol (crash-safe)

`checkpoint.md` (in this folder) is the single source of truth for progress.

**At the very start of every run:**
1. If `checkpoint.md` exists, read it. Resume from the first checkpoint that is not `DONE`. Do not redo `DONE` checkpoints (verify quickly that their files exist, then move on). If a checkpoint is `IN PROGRESS`, inspect the files/git log to see what was finished, then continue it.
2. If it does not exist, create it from the template at the bottom of this file.

**For every checkpoint:**
1. Before starting: set its status to `IN PROGRESS` and write the time. Save the file.
2. Do the work.
3. When done: set `DONE`, and add a log entry: time, what was built, files created/changed, how it was verified (commands + results), the git commit hash, and "Next: Cn".
4. `git add -A && git commit -m "Cn: <title>" && git push` (after C0 creates the remote). Put the commit hash in the log.
5. Update "Current checkpoint" and "Last updated" at the top.

Write to `checkpoint.md` at the *start* and *end* of every checkpoint, and also mid-checkpoint after any big step (e.g. after finishing each page group), so a crash loses at most a few minutes. Keep a "Manual steps remaining for the owner" list up to date.

## 2. Checkpoints

### C0 — Preflight, repo, Vercel project, and ask the owner everything FIRST

Do all of this before any real coding, because the owner may leave soon.

1. Verify the files exist: `planning.md`, `ui.md`, `build.md`, `status.md`, `UI_AND_FEATURES.md`, `lib/types.ts`, `lib/scheduler.ts`, `lib/substitution.ts`. If `lib/` is missing, rebuild the scheduler and substitution from `planning.md` section 5 (and `UI_AND_FEATURES.md`), keeping the same exported names (`generateOnce`, `generateBest`, `scoreTimetable`, `runSubstitution`, types in `types.ts`), and log this in Decisions.
2. Verify tools: `node -v` (18+), `npm -v`, `git --version`, `gh auth status`, `vercel whoami`. GitHub and Vercel are already logged in. If one is not, tell the owner exactly what to run in the first message below.
3. Add a minimal Next.js (App Router, TypeScript) scaffold by hand (do not use `create-next-app` in this non-empty folder): `package.json`, `tsconfig.json` (with `@/*` paths), `next.config.mjs`, `app/layout.tsx`, `app/page.tsx` ("ttgen"), `app/globals.css`, `.gitignore`. Install deps: `next react react-dom typescript @types/node @types/react next-auth@beta googleapis jspdf jspdf-autotable @upstash/redis tsx`.
4. `git init`, first commit, create a **private** GitHub repo named `ttgen` with `gh repo create ttgen --private --source . --push`.
5. Create and link a Vercel project named `ttgen` (`vercel link --yes`), connect it to the GitHub repo if possible, then deploy the scaffold once (`vercel deploy --prod --yes`) to learn the **production URL**. Log the URL in `checkpoint.md`.
6. Try to create the Redis store from the CLI (Upstash via the Vercel Marketplace, e.g. `vercel integration add upstash` or the Storage commands). If it cannot be done non-interactively, add it to the owner's list below.
7. Generate `AUTH_SECRET` yourself (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`) and save it to `.env.local` and to Vercel env (production + preview).
8. Create `.env.local` with empty placeholders for the values only the owner can provide.
9. **Post ONE message to the owner** (this is the only time you ask) with this exact checklist, filling in the real URL:

   > **Things only you can do (about 5 minutes). You can do them any time; I will keep building without waiting.**
   > 1. Google Cloud Console → create/select a project → enable **Google Sheets API** and **Google Drive API**.
   > 2. OAuth consent screen: External, app name "ttgen", your email as support/developer contact, scopes: only `.../auth/drive.file` (plus openid/email/profile). Set **Publishing status = In production** (no verification needed for this scope; this stops refresh tokens expiring after 7 days).
   > 3. Credentials → Create **OAuth client ID** → Web application. Authorized redirect URIs: `<PRODUCTION_URL>/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/google`. Copy the **Client ID** and **Client secret**.
   > 4. Credentials → Create **API key**, restrict it to the **Google Sheets API**. Copy it.
   > 5. Put these in `.env.local` in this folder: `GOOGLE_CLIENT_ID=`, `GOOGLE_CLIENT_SECRET=`, `GOOGLE_API_KEY=`.
   > 6. Redis (only if I could not create it): Vercel dashboard → Storage → create **Upstash Redis** (free) → connect it to the `ttgen` project. (Or paste its REST URL and token into `.env.local` as `KV_REST_API_URL`, `KV_REST_API_TOKEN`.)
   > I will pick the values up from `.env.local` automatically when I reach the deploy step.

10. Add the same list to `checkpoint.md` under "Manual steps remaining for the owner". **Do not wait for a reply.** Continue to C1 immediately.

### C1 — App foundation and auth
- Move/keep `lib/` as is; add path alias; add `lib/env.ts` that reads env vars and gives clear errors.
- Auth.js (next-auth v5) with the Google provider, scopes `openid email profile https://www.googleapis.com/auth/drive.file`, `access_type=offline`, `prompt=consent`; store/refresh the access token in the server session (JWT callback). Any Google account may sign in; each admin's data is isolated in a sheet in that account's own Drive (no allow-list).
- `middleware.ts` protecting `/admin/*` and admin APIs; `/login`, `/join/*`, `/v/*` public.
- `lib/sheets.ts`: `findSheet()` (Drive search for the app-created file tagged with an app property), 
`createSheet()` (all tabs and headers from `planning.md` section 3, seed S_CCA/S_STUDY/S_PROXY in Subjects plus default classes/periods and CCA fixed blocks), 
`getOrCreateSheet()`, `getSheetsClient(session)`.
- Pages: `/login`, `/` (admin home) per `ui.md`.

### C2 — Data layer
- `lib/data.ts`: load all tabs with one `batchGet` into `SchoolData` (periods in school order, availability as `teacherId|day|periodId`, `links` from ClassLinks) and helpers to write each tab; whole-timetable writes in one `batchUpdate`. Short in-memory cache (about 30 s) on reads, cleared on every write.
- Id helpers: subject id derived from the name; teacher id generation (T001, T002, ...).
- A pure-function test script (`npm run test:lib`, using tsx) for row ⇄ SchoolData mapping, with fake rows.

### C3 — Admin pages: teachers, classes, periods
- Everything in `ui.md` for `/admin/details`, `/admin/teachers` (+ new/[id] form with assignments and the
availability grid), `/admin/classes` (+ linked subjects), `/admin/periods` (+ Fixed periods section). Delete asks for confirmation. Validation
as in v1 (self-link rejected, new subject prompts to create).
- Leave the teacher-invite box on the teachers list as a stub until C6.

### C4 — Generate and substitutions
- Home "Generate Master Timetable": confirm → `generateBest` (server route) → write MasterTimetable + Meta (seed, score, time) → show study/proxy counts and the `warnings` list.
- `/admin/substitutions`: absent list add/delete; generate with `runSubstitution`; write TempTimetable.

### C5 — Views, CSV, PDF
- `/admin/view` menu and `/admin/view/[mode]` for the four modes exactly as `ui.md` (substituted-by-class lists only classes with a change; substituted-by-teacher report with `Cover: …`; linked subjects stacked in a cell; changed cells light yellow).
- Shared `TimetableGrid` component, `lib/csv.ts`, `lib/pdf.ts` (jsPDF + autotable, landscape A4, one class per page, **Download PDF (this class)** and **(all classes)**, `CCA`/`Proxy` black with white text, changed cells yellow in the substituted view). PDF runs client-side.

### C6 — Teacher invite and Pending
- `lib/kv.ts` (Upstash Redis; support both `KV_REST_API_*` and `UPSTASH_REDIS_REST_*` env names): invite secret per sheet id, snapshot of classes/subjects (for dropdowns) and of teachers (for the edit search), Pending list.
- Admin: create / regenerate / revoke link, open/close submissions, **Pending (n)** page with Approve / Edit / Reject / Approve all, change-request old-vs-new view, duplicate-name warning. Approve writes Teachers, Assignments, Availability, creates new subjects, assigns the teacher id, refreshes the snapshot.
- Public `/join/[secret]` exactly as in `ui.md`: form with availability grid, **Already submitted? Edit** search (type name, subject or number → list with No., Name, Subject(s) → pick → pre-filled form → Submit changes creates a change request). Closed/invalid link message.
- If Redis env vars are missing, show a clear "Teacher invites need Redis (see checkpoint.md)" message instead of crashing.

### C7 — Share and viewer
- `/admin/share`: turn sharing on/off via the Drive permissions API (anyone with the link: reader), show/copy `/v/<sheet-id>`, link to open the sheet.
- Public `/v/[sheetId]` and `/v/[sheetId]/[mode]`: server-side reads with `GOOGLE_API_KEY`, revalidate about 60 s, read-only, PDF/CSV buttons, footer "Request a change: contact admin", clear messages when sharing is off or nothing is generated yet.

### C8 — Env, deploy, smoke test
- Read `.env.local`. For every non-empty value, push it to Vercel (production + preview) with `vercel env add` (do not echo values). For anything still empty, add it to "Manual steps remaining" and make sure the app shows friendly errors instead of crashing.
- `npm run build`, then `vercel deploy --prod --yes`. Smoke test with HTTP requests: `/login` → 200, `/` → redirect to login, `/join/invalid` → friendly closed message, `/v/invalid` → friendly message. Log results.
- Run `npx tsx lib/demo.ts`; log the output.

### C9 — Wrap-up
- Write `README.md` (what it is, env vars, Google Cloud steps, how to run locally, how to deploy, how the admin uses it in 6 lines).
- Update `status.md` (done / not done / needs owner). Mark all checkpoints in `checkpoint.md`, list the exact remaining manual steps (e.g. "add Google credentials", "log in once and click Create sheet", "test the invite link"), final commit and push.
- Print a short final summary: production URL, repo URL, what works, what still needs the owner.

## 3. checkpoint.md template

```md
# ttgen — checkpoint

Last updated: <time>
Current checkpoint: C0
Production URL: <fill in at C0>
Repo: <fill in at C0>

## Status
| # | Checkpoint | Status | Commit |
|---|---|---|---|
| C0 | Preflight, repo, Vercel, ask owner | TODO | |
| C1 | App foundation and auth | TODO | |
| C2 | Data layer | TODO | |
| C3 | Admin pages: teachers, classes, periods | TODO | |
| C4 | Generate and substitutions | TODO | |
| C5 | Views, CSV, PDF | TODO | |
| C6 | Teacher invite and Pending | TODO | |
| C7 | Share and viewer | TODO | |
| C8 | Env, deploy, smoke test | TODO | |
| C9 | Wrap-up | TODO | |

Status values: TODO, IN PROGRESS, DONE, BLOCKED.

## Manual steps remaining for the owner
(keep this list current)

## Decisions
(every judgement call you made, one line each)

## Blockers
(exact error + what was tried)

## Log
(newest last: time, checkpoint, what was built, files, verification, commit)

## How to resume after a crash
Run the same command again from this folder. It reads this file and continues from the first checkpoint that is not DONE.
```
