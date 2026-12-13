# ttgen — Status

_Last updated: 2026-12-14_

## Summary

The web app is built and **deployed** at **https://ttgen-delta.vercel.app**. All screens
from `ui.md` exist, wired to Google Sheets and the ported scheduler. It builds and
typechecks cleanly and passes a local and a production smoke test. Google and Redis
credentials still need to be supplied by the owner; until then the login page shows a
"not configured" notice and invite pages show a friendly Redis message.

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

- Google OAuth client + API key and Upstash Redis credentials are still empty, so a real
  end-to-end run (real sheet, real invites) has not been exercised. The code paths are the
  ones that build and pass the smoke test.
- Upstash KV could not be created from the CLI (it requires accepting terms in a browser).

## Needed from the owner

1. Google Cloud: enable Sheets + Drive APIs, OAuth client (redirect URIs for
   `https://ttgen-delta.vercel.app/api/auth/callback/google` and `http://localhost:3000/...`),
   API key. Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_API_KEY`, `ADMIN_EMAIL`
   to `.env.local` and Vercel env, then redeploy.
2. Create/connect Upstash Redis (accept the Vercel integration terms in the browser, or
   Storage → Upstash) so `KV_REST_API_URL` / `KV_REST_API_TOKEN` get set; redeploy.
3. Sign in once, click **Create teacher invite link**, test an invite + approval, then turn
   on **Share** and open `/v/<sheet-id>`.

## Files

- `planning.md` spec · `ui.md` pages · `build.md` guide · `UI_AND_FEATURES.md` v1
- `lib/` scheduler + data/auth/sheets/kv/pdf/csv/viewmodel · `app/` pages + actions
- `components/` forms and grids
