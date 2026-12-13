# ttgen — checkpoint

Last updated: 2026-12-14 (C9)
Current checkpoint: C9 done
Production URL: (none — Vercel link/deploy BLOCKED, see Blockers)
Repo: https://github.com/ozain612/ttgen

## Status
| # | Checkpoint | Status | Commit |
|---|---|---|---|
| C0 | Preflight, repo, Vercel, ask owner | DONE (Vercel sub-steps BLOCKED) | 7d5fe9f |
| C1 | App foundation and auth | DONE | 7d5fe9f |
| C2 | Data layer | DONE | 7d5fe9f |
| C3 | Admin pages: teachers, classes, periods | DONE | 7d5fe9f |
| C4 | Generate and substitutions | DONE | 7d5fe9f |
| C5 | Views, CSV, PDF | DONE | 7d5fe9f |
| C6 | Teacher invite and Pending | DONE | 7d5fe9f |
| C7 | Share and viewer | DONE | 7d5fe9f |
| C8 | Env, deploy, smoke test | BLOCKED (deploy) / local smoke PASS | 7d5fe9f |
| C9 | Wrap-up | DONE | final commit |

Status values: TODO, IN PROGRESS, DONE, BLOCKED.

## Manual steps remaining for the owner
1. `vercel login` — the saved Vercel CLI token is invalid, so the project could not be linked/deployed.
2. Google Cloud: enable Sheets + Drive APIs; OAuth consent screen (External, scopes
   `.../auth/drive.file`, Publishing status = In production); OAuth client (Web) with
   redirect URIs `<PROD_URL>/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/google`;
   API key restricted to the Sheets API.
3. Put `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_API_KEY`, `ADMIN_EMAIL` in `.env.local`
   (and in Vercel env).
4. Create/connect Upstash Redis; put `KV_REST_API_URL`, `KV_REST_API_TOKEN` in `.env.local`
   (and Vercel env). Needed for the teacher invite + Pending features.
5. After deploy: sign in once, click **Create teacher invite link**, submit a test invite,
   approve it, then turn on **Share** and check `/v/<sheet-id>`.

## Decisions
- Vercel token invalid → deferred link/deploy/integration to owner; verified everything with `npm run build` + a local `next start` smoke test.
- Stored the substitution change list as JSON in the `Meta` tab (`temp_changes`) so the
  substituted views/report (yellow cells, `Cover: ...`) can be rendered later without
  recomputing; `LoadedData.tempChanges` parses it.
- Teacher invite snapshot (in KV) stores each approved teacher's full rows + availability
  (not just subjects) so the public "Already submitted? Edit" search can pre-fill and show
  old-vs-new change requests.
- `writeTab` does values.clear + values.update per tab (single-admin, last write wins).
  Timetable + Meta + AbsentList are written together with one `batchUpdate`.
- Availability in the invite form is stored as `day|periodId` keys (no teacher id yet);
  converted to `teacherId|day|periodId` on approval.
- "Other subject" in the invite form is stored as a name with an empty id; the subject is
  only created in the sheet on approval.
- Timetable PDFs/CSV run client-side (jsPDF + autotable) as specified.

## Blockers
- Vercel auth: `Error: The specified token is not valid. Use 'vercel login' to generate a new token.`
  This blocks `vercel link`, `vercel env add`, and `vercel deploy`. Fix: owner runs `vercel login`.

## Log
- 2026-12-14 C0: verified node 24 / npm 11 / git 2.55 / gh authed (ozain612); Vercel auth INVALID.
  Hand-built Next.js scaffold; installed deps (next-auth beta needed preact + preact-render-to-string
  added via --legacy-peer-deps). `git init` + commit; `gh repo create ttgen --private --source . --push`.
- 2026-12-14 C1–C7: built auth, sheets/data layer, admin CRUD, generate route, substitutions,
  4 view modes + CSV/PDF, teacher invites + pending, share + public viewer.
  Verified `npx tsc --noEmit` (clean), `npx tsx lib/test-data.ts` (pass), `npx tsx lib/demo.ts`
  (0 clashes, 0 split links, substitution 0 absent still teaching), `npm run build` (17 routes OK).
- 2026-12-14 C8: local `next start` smoke test — `/login` 200, `/` 307→login, `/join/invalid` 200,
  `/v/invalid` 200, `/v/invalid/class` 200. Vercel deploy BLOCKED (invalid token).
- 2026-12-14 C9: README + status.md updated.

## How to resume after a crash
Run the same command again from this folder. It reads this file and continues from the first checkpoint that is not DONE.
