# ttgen — Status

_Last updated: 2026-12-14_

## Summary

The web app is built. All screens from `ui.md` exist, wired to Google Sheets and the
ported scheduler. It builds and typechecks cleanly and passes a local production smoke
test. **Deployment is blocked on the owner running `vercel login`** (the saved Vercel
CLI token was invalid), and Google/Redis credentials still need to be filled in.

## Done

- Next.js app (App Router, TypeScript, `@/*` alias) in this folder, plain black-and-white UI.
- Auth.js (next-auth v5) Google sign-in, `drive.file` scope, offline access; access token
  refreshed in the JWT callback; `ADMIN_EMAIL` allow-list; `/admin/*` protected by middleware.
- `lib/sheets.ts`: find/create the data sheet, tag it, all tabs + headers, seed subjects,
  share on/off via the Drive permissions API.
- `lib/data.ts`: one `batchGet` → `SchoolData` (+ timetable, absent list, meta), 30 s cache
  cleared on write, batch writes, id helpers. `lib/test-data.ts` mapping test passes.
- Master generation, substitutions, linked subjects and class-teacher warnings (existing
  `lib/scheduler.ts`, `lib/substitution.ts`, `lib/demo.ts`).
- Admin pages: details menu, teachers (list/new/edit/delete with availability grid),
  classes (+ linked subjects), periods (fixed-day validation), generate, substitutions,
  views (4 modes) with CSV + class-wise PDF (jsPDF, client-side), share.
- `lib/kv.ts` + invite/pending: create/regenerate/revoke link, open/close submissions,
  public `/join/[secret]` form with availability grid and "Already submitted? Edit"
  search, Pending queue with Approve / Edit / Reject / Approve all and old-vs-new view.
- Public viewer `/v/[sheetId]` + `/v/[sheetId]/[mode]` (API-key reads, 60 s cache, no login).
- README, `.env.example`, `.gitignore`, `.env.local` (with generated `AUTH_SECRET`).
- Local production smoke test: `/login` 200, `/` → 307 redirect, `/join/invalid` 200
  friendly, `/v/invalid` 200 friendly, `/v/invalid/class` 200 friendly.

## Not done / blocked

- **Vercel project link + deploy + env push**: blocked — `vercel whoami` reported an
  invalid token. Owner must run `vercel login`.
- No live Google/Redis credentials yet, so real end-to-end runs (real sheet, real
  invites) were not exercised; they use the same code paths that pass the local build.

## Needed from the owner

1. `vercel login` (then the project can be linked/deployed).
2. Google Cloud: enable Sheets + Drive APIs, OAuth client (redirect URIs), API key.
3. Put `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_API_KEY`, `ADMIN_EMAIL`
   in `.env.local` (and in Vercel env).
4. Create/connect Upstash Redis and put `KV_REST_API_URL` / `KV_REST_API_TOKEN` (for invites).
5. Sign in once, then click **Create teacher invite link** and test an invite + share link.

## Files

- `planning.md` spec · `ui.md` pages · `build.md` guide · `UI_AND_FEATURES.md` v1
- `lib/` scheduler + data/auth/sheets/kv/pdf/csv/viewmodel · `app/` pages + actions
- `components/` forms and grids
