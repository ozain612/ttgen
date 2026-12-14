# ttgen — Timetable Generator (web)

A web version of the v1 Tkinter + MariaDB Timetable Generator. Next.js (App Router,
TypeScript) on Vercel. Core data lives in a Google Sheet in the admin's own Drive;
a shared invite link lets teachers submit their details for approval; a read-only
share link lets everyone view timetables.

## What it does

- Any Google account can sign in as an admin of its own timetable.
- On first login the app creates **"Timetable Generator Data"** in the admin's Drive
  with all tabs and headers, and reuses it afterwards.
- Manage teachers (with weekly availability + subject assignments), classes
  (linked/parallel subjects) and class timings (fixed periods such as CCA).
- Generate the **master timetable** (best-of-N search) and see study/proxy counts and warnings.
- Manage an absent list and generate a **temporary substitution timetable**.
- View master/substituted timetables by class and by teacher, export **CSV**, and
  download **class-wise PDFs** (client-side).
- Shared **teacher invite link** (`/join/<secret>`) with a Pending review queue
  (Approve / Edit / Reject / Approve all, change requests).
- **Share** toggle that makes the sheet "anyone with the link can view"; the public
  viewer lives at `/v/<sheet-id>`.

## Environment variables

See `.env.example`. Put real values in `.env.local`.

```
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
AUTH_SECRET=              # random: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
GOOGLE_API_KEY=           # viewer reads of the shared sheet (restrict to Sheets API)
KV_REST_API_URL=          # or UPSTASH_REDIS_REST_URL   (teacher invites only)
KV_REST_API_TOKEN=        # or UPSTASH_REDIS_REST_TOKEN
```

Teacher invites (and the Pending queue) need Redis; without it the app still works
and shows a friendly message on the invite pages.

## Google Cloud setup (one time)

1. Create/select a project and enable **Google Sheets API** and **Google Drive API**.
2. OAuth consent screen: External, app name "ttgen". Scopes: `.../auth/drive.file`
   (plus the default openid/email/profile). Set **Publishing status = In production**
   (no verification is needed for `drive.file`; this keeps refresh tokens from
   expiring after 7 days).
3. Create an **OAuth client ID** (Web application). Redirect URIs:
   `https://<your-app>.vercel.app/api/auth/callback/google` and
   `http://localhost:3000/api/auth/callback/google`.
4. Create an **API key**, restricted to the Google Sheets API (used by the viewer).
5. Create a **free Upstash Redis** store (Vercel → Storage → Upstash) for the invites.

## Run locally

```
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

```
npm run build      # production build
npm run test:lib   # asserts the sheet-row <-> SchoolData mapping
npm run test:setup # default classes/periods + sheet reuse
npm run test:isolation # per-sheet cache keying
npm run demo       # scheduler comparison + clash check on a synthetic school
```

## Deploy to Vercel

1. `vercel login` (the CLI token must be valid), then `vercel link` and
   `vercel deploy --prod`.
2. Add every env var above in Vercel → Settings → Environment Variables
   (Production and Preview).
3. Add `https://<your-app>.vercel.app/api/auth/callback/google` to the OAuth client.

## How the admin uses it (6 lines)

1. Sign in with Google; the data sheet is created on first login.
2. **1. Update Details** → add teachers, classes and class timings.
3. **2. Generate Master Timetable** → confirm; review any warnings.
4. **4. Manage Substitutions** → add absent teachers → generate.
5. **3. View Timetables** → view by class/teacher, download PDF or CSV.
6. **5. Share** → turn on sharing and copy the viewer link for everyone else.
