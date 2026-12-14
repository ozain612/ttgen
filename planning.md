# ttgen — Timetable Generator v2.0 (Planning)

Web version of the v1 Tkinter + MariaDB Timetable Generator. This file is the spec: what we are building and every decision made so far. `build.md` says how to build it; `status.md` says where we are.

## 1. Goals

1. Web app hosted on **Vercel** (replaces the Tkinter desktop app).
2. **Google Sheets** replaces the MariaDB database.
3. **Download PDF class-wise** (one class, or all classes in one file).
4. Keep all v1 features: teachers, classes, class timings, master timetable generation, substitutions, timetable views, CSV export.

## 2. Roles and access

| Role | Login | Can do |
|---|---|---|
| **Admin** | Sign in with Google (own account) | Everything: edit data, generate, substitutions, share link, teacher invite + approvals |
| **Everyone else** | None | Read-only: view timetables, download PDFs via the share link |

- Only the admin logs in. Others who want a change contact the admin (put a "Request a change: contact admin" line in the viewer footer).
- Any Google account may sign in; each admin's data is isolated in a sheet in that account's own Drive. Admin reads/writes and caches are keyed by sheet id, and invites/Pending are stored under per-sheet KV keys, so one admin can never see another's data.
- Edit routes must not be reachable without the admin session.

## 3. Data: Google Sheets in the admin's own Drive

- On first login the app **creates a spreadsheet "Timetable Generator Data" in the admin's Drive** with all tabs and headers, seeded with defaults: 48 classes (`1A`–`12D`), 8 periods (`P1`–`P8`) and CCA fixed on Saturday `P1`/`P2`. While this runs the dashboard shows "Setting up your timetable…".
- Scope: **`drive.file` only** (plus openid/email/profile). The Sheets API accepts `drive.file` for files the app created, so no broader Sheets scope is needed. `drive.file` is a non-sensitive scope: no Google app verification, and the OAuth consent screen can be set to **In production** so refresh tokens do not expire after 7 days.
- On later logins the app finds the sheet again (Drive search for the app-created file, using an app property tag).
- No service account, no database for core data.

### Tabs

| Tab | Columns |
|---|---|
| Teachers | id, name, class_teacher_of |
| Classes | id, name |
| Subjects | id, name (seed S_CCA, S_STUDY, S_PROXY) |
| Assignments | teacher_id, class_id, subject_id |
| ClassLinks | class_id, subject_a, subject_b |
| Periods | id, start, end, fixed_day (legacy; migrated to FixedPeriods) |
| FixedPeriods | id, name, day, period_id (one row per day+period; e.g. CCA Saturday P1/P2) |
| Availability | teacher_id, day, period_id (only AVAILABLE rows are stored) |
| MasterTimetable | class_id, day, period_id, subject_id, teacher_id |
| AbsentList | teacher_id |
| TempTimetable | same columns as MasterTimetable |
| Meta | key, value (last_generated, seed, score) |

- Subject id is derived from the subject name (same as v1). Teacher ids are auto-generated on approval.
- Read each tab in one `batchGet` and cache briefly (Sheets quota ~60 reads/min). Write the whole timetable in a single `batchUpdate`.
- No transactions: last write wins (acceptable, single admin).

## 4. Screens (admin) — same as v1, as web pages (page-by-page detail is in `ui.md`)

Public home (`/`) → Admin sign-in → Dashboard (`/admin`) → Update Details (Teachers, Classes, Class Timings) · Generate Master Timetable · View Timetables · Manage Substitutions. Full v1 behaviour is in `UI_AND_FEATURES.md`.

New or changed vs v1:
- **Public home** with an admin sign-in button; the dashboard lives at `/admin`.
- **First sign-in setup**: the sheet is created and seeded automatically; a "Setting up your timetable…" state covers the wait.
- **Share** button (see section 7).
- **Teacher invite** in Add Teachers (see section 6).
- **PDF download** on timetable views (section 8).

## 5. Scheduler (already ported, see `lib/`)

Port of `timetable_generator.py` and `substitution.py` to TypeScript, pure in-memory, no I/O. Runs in a Vercel API route.

**Master generation**
1. Book fixed blocks (e.g. CCA) from `FixedPeriods` for all classes (no teacher consumed).
2. Class teacher gets the first period of each day with their own class.
3. Fill remaining slots per class/day/period: assigned subject teacher (available and free) → any free available teacher (Proxy) → Study Period.

**Upgrade (done): best-of-N search.** `generateBest` runs the generator up to 40 times (or ~6 s) and keeps the best result. Score (lower is better): 100 per study period, 10 per proxy period, 3 per lesson beyond two of the same subject in a class on one day, 1 per lesson of imbalance between a class's most- and least-taught subject. Inside each run, subjects are tried least-taught first (random tie-break); `balance: false` turns this off. Seeded RNG so a result can be reproduced from its seed.

**Substitution.** Copies master to temp. For each absent teacher's slots: another teacher assigned to that class → any free teacher (Proxy) → Study Period. Runs 25 random attempts and keeps the one with the fewest study then proxy periods. Returns a change list used for yellow highlights and the absent-teacher report.

**Deliberate differences from the Python code**
- Substitution now checks teacher availability (Python did not visibly).
- An absent colleague is never chosen as cover (Python could).

**Linked (parallel) subjects — implemented.** A link in ClassLinks means two (or more, chains are merged) subjects of one class run in the **same period**, because not all students take both (example: CS and Bio, each group taught by its own teacher). The generator treats a linked group as one unit: one class slot, one entry per subject, each with its own teacher; all teachers must be available and free or the group is not placed there. If the class teacher's subject is in a group, the whole group takes the class teacher's first period. A timetable cell for such a slot shows every subject with its teacher (e.g. `CS – T1` / `Bio – T2`).

**Class-teacher first period vs availability — implemented.** The class teacher's first period now respects availability. If the class teacher is unavailable (or already booked), the slot is filled normally and the run returns a **warning** that the admin sees after generating. A missing teacher for another subject of a linked group also raises a warning. When comparing best-of-N runs, each warning counts against a run.

## 6. Teacher invite link (self-registration)

- In **Add Teachers**, admin clicks **Create teacher invite link** and gets `/join/<secret>`. **One shared link** for all teachers (not per-teacher).
- Teachers (no login) fill in: name; class teacher of (optional); one or more Class + Subject rows from dropdowns of the real classes/subjects, with an "Other subject" option for new ones.
- Submissions go to a **Pending** list in a small free store (Vercel KV / Upstash Redis), **not** straight into the sheet. Reason: writing to the admin's Drive without the admin logged in would require storing their Google refresh token, which we avoid.
- Admin reviews Pending: **Approve / Edit / Reject / Approve all**. On approve the app writes to Teachers, Assignments (and Availability if provided) and generates the teacher id. Duplicate-name warning shown.
- Admin can regenerate/revoke the link and close/reopen submissions.
- **No spam/abuse safeguards** (all teachers are from the same organisation). Link is just an unguessable secret.
- Dropdown options come from a snapshot of classes and subjects stored in KV when the link is created/refreshed (so it works even if sharing is off). Secret is stored in KV keyed by sheet id; no secrets in the sheet.

**Confirmed:**
- The form includes the teacher's **weekly availability grid** (same clickable grid as the admin's).
- The form has an **"Already submitted? Edit"** button. The teacher types their **name, a subject, or their number** (teacher id) and a list pops up showing **No., Name and Subject(s)**. They pick their row and the form opens pre-filled for editing.
  - The search list comes from a snapshot in KV (approved teachers plus pending submissions). Pending entries show "Pending" in place of a number.
  - Editing never writes to the sheet directly. The edit goes into the Pending list as a **change request** for that teacher (for a pending entry it replaces the earlier submission). The admin sees what changed and approves.
  - Since the search lists everyone and there are no safeguards, any teacher could edit another's entry; the admin approval step is what catches that.

## 7. Share link and read-only viewer

- Admin clicks **Share**: app sets the sheet to "anyone with the link can view" (Drive permissions API, allowed for app-created files) and shows `/v/<sheet-id>`.
- Viewer pages read the sheet server-side with a plain Google **API key**, cached briefly (Next revalidate). No viewer login.
- Viewers see: master timetable by class and by teacher, substituted timetable by class and by teacher, PDF downloads. No edit buttons.
- Substitutions are visible only after the admin generates them.
- Note: anyone with the link can read the timetable data (names + schedules). Admin can turn sharing off.

## 8. PDF export

- **jsPDF + jspdf-autotable, in the browser** (no server load).
- **One class:** landscape A4, days as rows, periods as columns, subject on line 1 and teacher on line 2.
- **All classes:** same layout, one page per class, single file.
- Works on the substituted view too (changed cells highlighted).
- A slot with linked subjects lists each subject with its teacher in the same cell.
- Fixed-block (e.g. `CCA`) and `Proxy` cells black with white text. Plain black-and-white layout.
- CSV export from v1 is kept.

## 9. UI style

UI does not matter. Plain white background, black text, **black buttons**, plain tables/forms, one small CSS file, no UI library. Availability grid: white = off, black = on, fixed slots greyed with the block name. Timetable grid: light-grey headers; fixed blocks/`Proxy` black with white text; substituted changes light yellow.

## 10. Stack

Next.js (App Router, TypeScript) on Vercel · Auth.js with Google provider · `googleapis` · Vercel KV/Upstash (invite + pending only) · jsPDF + autotable.

Env vars: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET`, `GOOGLE_API_KEY` (viewer reads), `KV_*` / `UPSTASH_*`. There is no `ADMIN_EMAIL` allow-list: any Google account can sign in and gets its own isolated data sheet.

## 11. Build order

1. Google sign-in, auto-create sheet + tabs.
2. Admin pages (v1 screens) wired to the scheduler.
3. Shared teacher link + Pending review list.
4. Share link + read-only viewer pages.
5. Class-wise PDF download.

## 12. Open questions

None open. Resolved: availability in the invite form (yes); editing/resubmitting (yes, "Already submitted? Edit"); linked subjects run in the same period; class-teacher first period respects availability and warns.
