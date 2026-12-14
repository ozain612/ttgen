# ttgen — Build Guide

Instructions for building ttgen (Timetable Generator v2.0). Read `planning.md` first (the spec and all decisions) and `ui.md` (what is on each page), then follow this. Track progress in `status.md` and update it after each step.

## Rules

- Next.js App Router, TypeScript, deployed on Vercel. No UI library.
- UI: white background, black text, black buttons, plain tables/forms, one small `globals.css`. Do not spend time on styling.
- `lib/types.ts`, `lib/scheduler.ts`, `lib/substitution.ts` already exist and are tested. Do not rewrite them; import and use them. They are pure functions with no I/O.
- Never request Google scopes beyond `openid email profile` and `https://www.googleapis.com/auth/drive.file` (Sheets API calls work with `drive.file` for files the app created). No service account.
- Never store the admin's Google refresh token outside the Auth.js session.
- Teacher invite submissions go to Vercel KV/Upstash (Pending), never directly into the sheet.
- Read each sheet tab with one `batchGet`; write the timetable with one `batchUpdate`. Cache reads briefly.
- Admin routes must check for a signed-in Google session. Any Google account is an admin of its own data; every read/write and cache must be scoped to that user's sheet id. Viewer routes are read-only.

## Target structure

```
ttgen/
  app/
    page.tsx                  home (public: intro + admin sign-in button)
    login/                    sign in with Google (goes to /admin)
    admin/
      page.tsx                dashboard (auth-gated; first sign-in creates + seeds sheet)
      teachers/               list, add, edit, delete, invite + pending
      classes/                list, add, edit, delete (+ linked subjects)
      periods/                list, add, edit, delete
      generate/               run master generation
      substitutions/          absent list + generate temp timetable
      view/                   timetable views (class / teacher / substituted)
      share/                  share toggle + link
    join/[secret]/            public teacher self-registration form
    v/[sheetId]/              public read-only viewer pages
    api/                      route handlers
  lib/
    types.ts scheduler.ts substitution.ts demo.ts   (existing)
    defaults.ts               default classes/periods + seed helpers
    ensure-sheet.ts           find-or-create guard (tested without Google)
    sheets.ts                 Sheets/Drive helpers (create, find, read, write)
    data.ts                   sheet rows <-> SchoolData
    kv.ts                     invite + pending store
    pdf.ts                    jsPDF class-wise export
    csv.ts                    CSV export
  auth.ts                     Auth.js config
```

## Steps

### Step 1 — Sign-in and sheet creation
1. Create the Next.js app. Install `next-auth` (Auth.js), `googleapis`, `jspdf`, `jspdf-autotable`, `@vercel/kv` (or `@upstash/redis`).
2. Auth.js Google provider with scopes `openid email profile https://www.googleapis.com/auth/drive.file`; request offline access so the token refreshes. Keep the access token in the session on the server only.
3. `lib/sheets.ts`:
   - `findSheet()`: Drive search for the app-created "Timetable Generator Data" file (tag it with an app property on creation).
   - `createSheet()`: create the spreadsheet with all tabs and header rows from `planning.md` section 3; seed Subjects with `S_CCA`, `S_STUDY`, `S_PROXY`, plus the default classes/periods and CCA fixed blocks.
   - `getOrCreateSheet()`: used after login.
4. Acceptance: first login creates the sheet in the admin's Drive seeded with the default classes/periods and shows a "Setting up your timetable…" state until it is ready; second login reuses the same sheet (never a second one).

### Step 2 — Admin pages
1. `lib/data.ts`: load all tabs into a `SchoolData` (periods sorted in school order, fixed blocks from `FixedPeriods`, availability as `teacherId|day|periodId` keys) and write changes back. Old sheets with `Periods.fixed_day` are migrated to CCA `FixedPeriods` rows and the column is cleared.
2. Load ClassLinks into `SchoolData.links`. A timetable slot can hold several entries (linked subjects): in all views, CSV and PDF show each subject with its teacher in the same cell. Build the v1 screens as pages (see `UI_AND_FEATURES.md`): Manage Teachers (add/edit/delete; class teacher; subject assignments with create-subject-on-the-fly; availability grid with "Apply Monday to All"), Manage Classes (linked subjects, self-link rejected), Manage Class Timings (periods plus a Fixed periods section: name, days, periods, always placed for every class).
3. Generate Master Timetable: confirm, then `generateBest(data)`, write MasterTimetable in one `batchUpdate`, store seed and score in Meta, show study/proxy counts and the run's `warnings` list (class teacher unavailable, linked teacher missing).
4. Manage Substitutions: AbsentList add/delete; generate with `runSubstitution(master, absentIds, data)`; write TempTimetable.
5. View Timetables: by class, by teacher, substituted by class (changed cells yellow, only classes with a change listed), substituted by teacher (report with `Cover: …`). Each cell: subject on line 1, teacher (or class in teacher view) on line 2. CSV export as in v1.
6. Acceptance: all v1 flows work against the sheet; no double-bookings (run the check in `lib/demo.ts` against real data).

### Step 3 — Teacher invite and Pending
1. `lib/kv.ts`: store invite secret per sheet id, a snapshot of classes and subjects for the form dropdowns, and the Pending list.
2. Admin UI in Add Teachers: create / regenerate / revoke link, open/close submissions.
3. `/join/[secret]`: public form — name, class teacher of (optional), Class + Subject rows (dropdowns, plus "Other subject"), and the weekly availability grid. Add an **"Already submitted? Edit"** button: the teacher types a name, subject or number, a list pops up showing No., Name and Subject(s) (from a KV snapshot of approved teachers + pending entries; pending shows "Pending"), they pick a row and the form opens pre-filled. Saving creates a change request in Pending (replacing the earlier entry if it was still pending); it never writes to the sheet directly. Keep the KV snapshot in sync on approve/reject.
4. Admin Pending list: Approve / Edit / Reject / Approve all, duplicate-name warning. On approve write Teachers, Assignments (and Availability), generate teacher id, create new subjects if needed.
5. No spam protection needed.

### Step 4 — Share link and viewer
1. Share button: set the sheet to "anyone with the link can view" via the Drive permissions API; show `/v/<sheet-id>`; allow turning it off.
2. `/v/[sheetId]`: server components read the sheet with `GOOGLE_API_KEY`, cached (revalidate ~60 s). Pages: master by class, master by teacher, substituted by class, substituted by teacher. No edit controls. Footer: "Request a change: contact admin".

### Step 5 — PDF
1. `lib/pdf.ts` with jsPDF + autotable, landscape A4: days as rows, periods as columns, subject on line 1 and teacher on line 2. Fixed blocks/`Proxy` cells black with white text.
2. Buttons: **Download this class** and **Download all classes** (one page per class). Also on the substituted view with changed cells highlighted. Available in both admin and viewer pages. Runs client-side.

## Environment variables

```
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
AUTH_SECRET=
GOOGLE_API_KEY=          # viewer reads of the shared sheet
KV_REST_API_URL=         # or UPSTASH_REDIS_REST_URL
KV_REST_API_TOKEN=
```

Google Cloud setup (one time): create a project, enable the Sheets API and Drive API; configure the OAuth consent screen and set it to **In production** (drive.file needs no verification; in Testing mode refresh tokens expire after 7 days); create an OAuth client (web) with redirect `https://<your-app>.vercel.app/api/auth/callback/google` (and localhost for dev); create an API key restricted to the Sheets API.

## Testing

- `npx tsx lib/demo.ts` runs the scheduler comparison (v1-style single run vs best-of-40) and a clash check on a synthetic school.
- `npm run test:setup` checks the 48 default classes, 8 default periods and that an existing sheet is reused instead of created again.
- `npm run test:isolation` checks that the 30 s admin cache is keyed per sheet id, so two admins on one warm instance never share data.
- Test with real data once the admin pages exist: generate, check no teacher or class is double-booked, run a substitution for two absent teachers, confirm no absent teacher still has a lesson.

## Done when

All five steps work end to end on Vercel, with the admin signed in via their own Google account, a shared viewer link working without login, teachers able to submit via the shared invite, and class-wise PDFs downloading.
