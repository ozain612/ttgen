# ttgen — Status

_Last updated: 2026-12-14_

## Summary

The web app is built and **deployed** at **https://ttgen-delta.vercel.app** (also
**https://ttgen.phelwick.pro**). All screens from `ui.md` exist, wired to Google Sheets and
the ported scheduler. It builds and typechecks cleanly and passes a production smoke test.
Google OAuth + API creds and `ADMIN_EMAIL` are set in Vercel (prod + preview), so the login
page now shows Google sign-in. Only Upstash Redis is still unconfigured, so invite pages show
a friendly Redis message; the rest of the app works.

## Done

- Next.js app (App Router, TypeScript, `@/*` alias) in this folder, plain black-and-white UI.
- Auth.js (next-auth v5) Google sign-in, `drive.file` scope, offline access; access token
  refreshed in the JWT callback; `ADMIN_EMAIL` allow-list; `/admin` and `/admin/*` protected by
  middleware; sign-in returns to `/admin`.
- Public home at `/` (intro + black Admin sign-in button); dashboard moved to `/admin`, which
  creates + seeds the sheet on the first sign-in behind a "Setting up your timetable…" state and
  reuses it afterwards. `lib/ensure-sheet.ts` + `lib/test-setup.ts` (`npm run test:setup`) pin
  the 48-class / 8-period defaults and sheet reuse.
- `lib/sheets.ts`: find/create the data sheet, tag it, all tabs + headers, seed system subjects
  plus default classes/periods, share on/off via the Drive permissions API.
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
- Default data: new sheets seeded with classes 1A–12D and periods P1–P8 (lunch 11:00–11:30
  skipped, P1/P2 fixed Saturday for CCA); idempotent **Load default classes and periods** button
  on `/admin/details`. Invite subject dropdown hides `S_CCA`/`S_STUDY`/`S_PROXY`; invite KV
  snapshot auto-refreshes on data changes and each `/admin/teachers` load; empty classes/periods
  shows a clear message.
- README, `.env.example`, `.gitignore`, `.env.local` (with generated `AUTH_SECRET`).
- Production smoke test (both domains): `/` 200 public home (intro + Admin sign-in), `/admin`
  302 → `/login` when signed out, `/login` 200 with Google sign-in, `/join/invalidsecret` 200
  friendly, `/v/invalidsheet` and `/v/invalidsheet/class` 200 friendly.

## Not done / blocked

- Upstash Redis is not connected yet, so real teacher invites / Pending edits have not been
  exercised end to end. The code paths build and the pages render their friendly fallback.
- Real sheet generation via Google has not been exercised against a live account yet (creds
  are wired; do a first sign-in to confirm).

## Needed from the owner

1. Create/connect Upstash Redis (accept the Vercel integration terms in the browser, or
   Vercel → Storage → Upstash) so `KV_REST_API_URL` / `KV_REST_API_TOKEN` get set; then redeploy
   (`vercel deploy --prod --yes`). 
2. Sign in at https://ttgen-delta.vercel.app (this domain is the registered OAuth redirect),
   click **Create teacher invite link**, test an invite + approval, then turn on **Share** and
   open `/v/<sheet-id>`. To use https://ttgen.phelwick.pro for login, add its
   `/api/auth/callback/google` URI in Google Console first.
3. Push commits with git author `ozain612@gmail.com` (the repo owner's GitHub email) so the
   Vercel GitHub deploy can match it; `omarzainatschool@gmail.com` was blocked as unmatched
   ("could not be matched to a GitHub account"). Node is pinned to `24.x`.

## Files

- `planning.md` spec · `ui.md` pages · `build.md` guide · `UI_AND_FEATURES.md` v1
- `lib/` scheduler + data/auth/sheets/kv/pdf/csv/viewmodel · `app/` pages + actions
- `components/` forms and grids
