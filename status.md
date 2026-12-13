# ttgen — Status

_Last updated: 2026-12-14_

## Summary

Planning is finished and the scheduler is ported and tested. The web app itself (everything in the build order) has not been started.

## Done

- v1 reviewed: `UI_AND_FEATURES.md`, `timetable_generator.py`, `substitution.py`.
- Architecture and decisions agreed (see `planning.md`): Next.js on Vercel, Google Sheets in the admin's own Drive, admin-only Google login, read-only share link for everyone else, shared teacher invite link with Pending approval, class-wise PDF, plain black-and-white UI.
- Scheduler ported to TypeScript in `lib/`:
  - `types.ts` — shared types, special subject ids, seeded RNG.
  - `scheduler.ts` — `generateOnce`, `scoreTimetable`, `generateBest` (best-of-N, default 40 runs / ~6 s). Now also: linked subjects scheduled in the same period, class-teacher first period respects availability, and a `warnings` list.
  - `substitution.ts` — `runSubstitution` with availability check, absent colleagues excluded, best of 25 attempts, change list for highlights and reports.
  - `demo.ts` — synthetic-school test script.
- Linked subjects and class-teacher warnings tested on synthetic data: linked groups never split, no teacher double-booked, warnings raised when the class teacher is unavailable.
- Tested on synthetic data: no class or teacher double-bookings; best-of-40 cut the penalty score from about 189 (single run) to about 11, about 65 ms per search. The improvement came from subject balance. Study and proxy counts did not move in either test (zero in the easy case, capacity-forced in the tight case), so the effect on real data is unknown.

## Not started

1. Google sign-in and auto-creating the sheet and tabs.
2. Admin pages wired to the scheduler.
3. Shared teacher invite link and Pending review list.
4. Share link and read-only viewer pages.
5. Class-wise PDF download.

## Open questions

None. Resolved (2026-12-14): invite form includes availability; teachers can edit via "Already submitted? Edit" (edits go to Pending as change requests); linked subjects run in the same period (e.g. CS and Bio); class-teacher first period respects availability, fills the slot normally and warns the admin otherwise.

## Needed from the admin before Step 1

- A Google Cloud project with the Sheets and Drive APIs enabled, an OAuth client, and an API key (see `build.md`).
- A Vercel account/project and a free KV or Upstash Redis store (for Step 3).

## Next action

Scaffold the Next.js project and build Step 1.

## Files

- `planning.md` — spec and all decisions
- `ui.md` — what is on each page
- `build.md` — how to build, step by step
- `status.md` — this file
- `lib/` — scheduler, substitution, types, demo
