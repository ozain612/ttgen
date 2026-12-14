# ttgen — checkpoint

Last updated: 2026-12-14 (fixed periods tab + inline Other subject)
Current checkpoint: C12 done (fixed periods + join fixes deployed)
Production URLs: https://ttgen-delta.vercel.app  and  https://ttgen.phelwick.pro
Repo: https://github.com/ozain612/ttgen

## Status
| # | Checkpoint | Status | Commit |
|---|---|---|---|
| C0 | Preflight, repo, Vercel, ask owner | DONE | 7badc26 |
| C1 | App foundation and auth | DONE | 7d5fe9f |
| C2 | Data layer | DONE | 7d5fe9f |
| C3 | Admin pages: teachers, classes, periods | DONE | 7d5fe9f |
| C4 | Generate and substitutions | DONE | 7d5fe9f |
| C5 | Views, CSV, PDF | DONE | 7d5fe9f |
| C6 | Teacher invite and Pending | DONE | 7d5fe9f |
| C7 | Share and viewer | DONE | 7d5fe9f |
| C8 | Env, deploy, smoke test | DONE | c840438 |
| C9 | Wrap-up | DONE | c840438 |
| C10 | Public home, `/admin` dashboard, first-sign-in setup | DONE | b4bc274 |
| C11 | Any Google account + per-sheet isolation; remove ADMIN_EMAIL | DONE | f25755e |
| C12 | FixedPeriods tab + fixed blocks; inline "Other" subject + near-duplicate flag; Playwright tests | DONE | 8833288 |

Status values: TODO, IN PROGRESS, DONE, BLOCKED.

## Manual steps remaining for the owner
1. **Google Cloud** — DONE except confirm Sheets + Drive APIs are enabled and the API key is
   restricted to the Sheets API. OAuth client already has redirect URIs
   `https://ttgen-delta.vercel.app/api/auth/callback/google` and
   `http://localhost:3000/api/auth/callback/google`. If you log in via the custom domain,
   also add `https://ttgen.phelwick.pro/api/auth/callback/google` in Google Console.
2. **Env vars** — DONE. `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_API_KEY` and
   `AUTH_SECRET` are set in Vercel Production + Preview and in `.env.local`. `ADMIN_EMAIL` was
   removed from the code, `.env.local` and Vercel (any Google account is now an admin of its own
   sheet).
3. **Redis for teacher invites / Pending** — DONE. `KV_REST_API_URL` / `KV_REST_API_TOKEN`
   (and the Upstash variants) are set in Vercel Production + Preview; the local `.env.local`
   placeholders are empty, which is fine for builds. Real invites still need a signed-in test.
4. Next: sign in once, confirm the first-sign-in setup seeded the sheet, click **Create teacher
   invite link**, submit a test invite and approve it, then turn on **Share** and open
   `/v/<sheet-id>`.

## Gotchas fixed this run (so they don't recur)
- Project Node.js version was `26.x` (discontinued) → set to `24.x` via API, and pinned
  `engines.node = "24.x"` in `package.json`. Until fixed, every Vercel build was BLOCKED/stuck.
- Vercel's GitHub deploy requires the commit email to match a GitHub account. The C12 commit
  was made as `omarzainatschool@gmail.com` per request, so its GitHub-triggered deploy was
  **blocked** ("GitHub couldn't verify an account for the commit"); the CLI deploy shipped it.
  Switch the author back to `ozain612 <ozain612@gmail.com>` if you need GitHub auto-deploys.
- `vercel deploy --prod --yes` first failed `Error: Not authorized` in this session; adding
  `--scope omarzainatschool-7280s-projects` fixed it. Keep using `Start-Job` + `--scope`.
- Added `*.log` to `.gitignore`.

## Decisions
- Vercel CLI was re-authenticated; project linked, GitHub connected, `AUTH_SECRET` pushed to
  Production + Preview, production deploy succeeded.
- Added `.npmrc` with `legacy-peer-deps=true` so Vercel's install matches the local resolution
  (next-auth beta + preact peer).
- Stored the substitution change list as JSON in the `Meta` tab (`temp_changes`) so substituted
  views/report can be rendered without recomputing.
- Teacher invite snapshot (KV) stores each approved teacher's rows + availability so the public
  "Already submitted? Edit" search pre-fills and shows old-vs-new change requests.
- Fixed periods moved out of `Periods.fixed_day` into a `FixedPeriods` tab (`name, day, period_id`,
  one row per day+period). `Period.fixedDay` is kept only as a legacy input and migrated to CCA
  rows on load; older sheets get the missing tab via `ensureTabs()`. The scheduler always books
  fixed blocks first for every class with `teacherId: null` and the substitution step never
  touches them. `fixedSubjectId()` = `S_CCA` for `CCA`, else `F_` + name slug.
- PART 1 limited to the public form: `/join` subject dropdown starts on `Select subject...`,
  `Other…` shows an inline text box (no `window.prompt`), names are trimmed/normalised, system
  and fixed-block subject ids are hidden, duplicate rows are dropped, and Pending flags a typed
  subject that already exists. The admin-side `TeacherForm` still uses its old prompt.
- Added dev-only `/dev/invite` harness (`notFound()` in production) so Playwright can test the
  form without Google sign-in (`npm run test:e2e`, chromium).
- `writeTab` = values.clear + values.update per tab (single admin, last write wins); timetable +
  Meta + AbsentList written in one `batchUpdate`.
- Invite availability stored as `day|periodId`, converted to `teacherId|day|periodId` on approval.
- "Other subject" in the invite form is stored as a name (empty id); created in the sheet on approval.
- PDFs/CSV run client-side (jsPDF + autotable).
- Default classes/periods live in `lib/defaults.ts`. New sheets get them at creation; the
  admin button appends only missing ids (idempotent, never overwrites/deletes).
- Invite snapshot is derived from the sheet on demand (`lib/invite-snapshot.ts`) and refreshed
  after data changes and on each `/admin/teachers` load; only `secret` + `open` are preserved.
- `/` is now a public home (intro + Admin sign-in button); the dashboard moved to `/admin`
  (still guarded by the admin layout + middleware) and login redirects to `/admin`.
- First sign-in creates and seeds the sheet inside `<Suspense fallback="Setting up your
  timetable…">`, so the wait is visible; later sign-ins reuse it. The find-or-create rule is
  in dependency-free `lib/ensure-sheet.ts`, tested by `npm run test:setup` (48 classes, 8
  periods, reuse). Route-level loading files were avoided so nested admin pages do not flash
  the setup state.
- No `ADMIN_EMAIL` allow-list: any Google account signs in and is the admin of its own sheet.
  Isolation rule: no global sheet-id cache (it made find/create per-token), and the 30 s admin
  data cache is keyed by sheet id via `lib/ttl-cache.ts` (tested by `npm run test:isolation`).
  Invite/Pending KV keys were already per sheet id; the viewer reads by sheet id.

## Blockers
- None for build/deploy. Google + Redis credentials are owner-provided (see manual steps).

## Log
- 2026-12-14 C0: verified node/npm/git/gh; hand-built Next.js scaffold; deps installed; `gh repo create ttgen --private --source . --push`.
- 2026-12-14 C1–C7: auth, sheets/data layer, admin CRUD, generate, substitutions, 4 view modes + CSV/PDF, teacher invites + pending, share + viewer.
  `tsc` clean, `test:lib` pass, `demo` (0 clashes), `npm run build` (17 routes OK).
- 2026-12-14 C8 (first pass): local `next start` smoke test passed; Vercel deploy BLOCKED (invalid token).
- 2026-12-14 C8 (resume): Vercel now authed as omarzainatschool-7280. `vercel link --yes` (GitHub connected),
  `AUTH_SECRET` added to Production + Preview, `vercel deploy --prod --yes --force` succeeded in ~3m.
  Production: https://ttgen-delta.vercel.app. Production smoke test: `/login` 200 (shows "not configured"),
  `/` 307, `/join/invalidsecret` 200 (Redis message), `/v/invalidsheet` 200 ("not available"),
  `/v/invalidsheet/class` 200. Upstash KV integration attempted; needs browser terms acceptance → owner step.
- 2026-12-14 C9: README + status.md updated (production URL).
- 2026-12-14 C8 (creds): read Google OAuth client from `Downloads/client_secret_*.json`
  (values not printed), wrote `GOOGLE_CLIENT_ID/SECRET`, `GOOGLE_API_KEY`, `ADMIN_EMAIL`
  (the allow-list, since removed in C11) to
  `.env.local` and Vercel Production+Preview.
  First redeploys kept stalling (UNKNOWN). Root causes found via the Vercel API:
  (a) project `nodeVersion` was `26.x` (discontinued) → set to `24.x` + pinned `engines.node`;
  (b) deployments were `BLOCKED` because the git author wasn't a team member → re-authored
  commits as `omarzainatschool@gmail.com`. Redeploy then went **Ready in 2m**.
  Live smoke test on both domains: `/login` 200 and shows Google sign-in (creds live),
  `/` 307, `/join/invalidsecret` 200 (Redis message), `/v/invalidsheet` 200. Aliases include
  `ttgen-delta.vercel.app`, `ttgen.phelwick.pro`, `ttgen-omarzainatschool-7280s-projects.vercel.app`.
- 2026-12-14 defaults + invites (commit 594db8f): added `lib/defaults.ts` (classes 1A..12D = 48;
  periods P1..P8, lunch 11:00-11:30 skipped, P1/P2 fixed Saturday for CCA). New sheets are seeded
  with these in `createSheet`; `/admin/details` has an idempotent **Load default classes and
  periods** button (`loadDefaults` action) that only appends missing ids and never overwrites or
  deletes. `/join` subject dropdown hides `S_CCA`/`S_STUDY`/`S_PROXY`. Invite KV snapshot now
  auto-refreshes via `lib/invite-snapshot.ts` after any class/period/subject/teacher change and on
  every `/admin/teachers` load (secret + open preserved, so links never need regenerating). Form
  shows "The admin has not set up classes/periods yet" and disables submit when empty.
  Typecheck + `test:lib` + `npm run build` pass. Generation with 48 classes / 8 periods / 288
  assignments: 2304/2304 entries, 0 warnings, 40 iterations in **406 ms**. Redeployed **Ready in
  59s**; live smoke test: `/login` 200 (Google sign-in), `/` 307, admin pages 302→`/login`,
  `/join/invalidsecret` 200, `/v/invalidsheet[/class]` 200.
- 2026-12-14 C10 public home + first-sign-in setup (commit b4bc274): `/` is now a public page
  ("Timetable generator for schools." + black Admin sign-in button + teacher/viewer hints); the
  dashboard moved to `app/admin/page.tsx` (title/email/sign-out/5 buttons unchanged) so `/admin`
  is the real login landing. Login `redirectTo` and the four sub-page back links now point to
  `/admin`; middleware matches `/admin` explicitly. The dashboard calls `getOrCreateSheet()`
  inside `<Suspense fallback="Setting up your timetable…">`, so the first sign-in creates + seeds
  the sheet (48 classes, 8 periods, system subjects) while the message shows, and later sign-ins
  reuse it. Extracted dependency-free `lib/ensure-sheet.ts` (`ensureSheet(find, create)`) and
  added `lib/defaults.ts` seed helpers/headers; `npm run test:setup` asserts 48 classes, 8
  periods, Saturday P1/P2 and no re-create when a sheet exists. `tsc` clean, `test:lib` +
  `test:setup` pass, `npm run build` OK (`/` static, `/admin` dynamic). Deployed **Ready in 1m**
  (alias `ttgen.phelwick.pro`). Live smoke (both domains): `/` 200 with intro + Admin sign-in +
  teacher hint, `/admin` 302 → `/login`, `/login` 200 with Google sign-in,
  `/join/invalidsecret` 200, `/v/invalidsheet[/class]` 200.
- 2026-12-14 author fix: Vercel blocked the GitHub-triggered deploy of `84a97e2` because commit
  email `omarzainatschool@gmail.com` "could not be matched to a GitHub account". Switched the
  repo's `user.email` to `ozain612@gmail.com` (GitHub owner) and `user.name` to `ozain612`.
  Future pushes from this folder use the matching identity; CLI deploys still work either way.
- 2026-12-14 C11 any-account + isolation (commit f25755e): removed the `ADMIN_EMAIL` allow-list
  (auth signIn callback, `.env.local`, Vercel Production/Preview) and the "not the admin" login
  message, so any Google account signs in and is admin of its own sheet. Fixed two cross-admin
  leaks for warm serverless instances: removed the global `cachedSheetId` in `lib/sheets.ts` (so
  find/create always use the caller's token) and made the 30 s admin cache keyed by sheet id
  (`lib/ttl-cache.ts`); added `npm run test:isolation`. Audited KV keys (already per sheet id),
  the viewer (reads by sheet id) and all admin writes (own token + own sheet). Existing behavior
  kept: public `/`, dashboard `/admin` with first-sign-in seed + setup message, defaults,
  idempotent load button, join dropdown hiding system subjects, auto invite-snapshot refresh,
  empty-state message. Updated docs (`ui.md`, `planning.md`, `build.md`, `README.md`, `RUN.md`,
  `.env.example`, `status.md`). `tsc` clean; `test:lib` + `test:setup` + `test:isolation` pass;
  `next build` OK (`/login` now static). CLI deploy **Ready in 2m**; the GitHub-triggered deploy
  for `f25755e` also went **Ready** (author `ozain612` matched, no switch needed).
  Live smoke (both domains): `/` 200 with intro + Admin sign-in + teacher hint, `/admin` 302 →
  `/login`, `/login` 200 with Google sign-in and no "not the admin" text,
  `/join/invalidsecret` 200, `/v/invalidsheet[/class]` 200. Redis KV vars are present in Vercel
  (Production + Preview); real invites still need a signed-in end-to-end test.
- 2026-12-14 C12 fixed periods + join fixes (commit 8833288, authored
  `omarzainatschool@gmail.com` as requested): moved fixed periods to a `FixedPeriods` tab and
  `SchoolData.fixedBlocks`, always placed first for every class with no teacher; legacy
  `Periods.fixed_day` migrates to CCA rows and missing tabs are auto-added. New fixed-period
  CRUD pages and an availability grid that locks fixed cells; substitution and teacher edits can
  no longer remove them. `/join` now shows an inline **Subject name** box for **Other…** (no
  browser prompt), hides system/fixed ids, normalises names, drops duplicate rows, and Pending
  warns when a typed subject already exists. Added `test:fixed`, Playwright config + dev-only
  `/dev/invite` harness, and `test:e2e` (2 passing). `tsc` clean; `test:lib`, `test:fixed`,
  `test:setup`, `test:isolation`, `demo` pass; `next build` OK (20 routes; `/dev/invite` 404s in
  production). GitHub-triggered deploy was **blocked** (commit email not matched); CLI deploy
  with `--scope omarzainatschool-7280s-projects` went **Ready in ~3m** and aliased both domains.
  Live smoke (both domains): `/` 200, `/login` 200, `/join/invalidsecret` 200,
  `/v/invalidsheet` 200, `/dev/invite` 404. Still needs a signed-in live test of seed/migration
  and the invite/Pending flow.

## How to resume after a crash
Run the same command again from this folder. It reads this file and continues from the first checkpoint that is not DONE.
