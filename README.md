# ttgen: Timetable Generator

**Generates a school timetable and automatically fills in for absent teachers. Nothing to install.**

🔗 **Live: [ttgen-delta.vercel.app](https://ttgen-delta.vercel.app)** · Desktop v1: [ttgen-desktop](https://github.com/ozain612/ttgen-desktop)

![Timetable preview](screenshots/timetable-preview.png)

Making a school timetable by hand is slow, and every teacher absence breaks it. The desktop version has been used at my school since 2025. This web version needs no installation.

## Automatic substitutions
Mark a teacher absent and every one of their periods is covered. For each period it tries a teacher who already teaches that class, then any free teacher, and only then a study period. It never picks another absent teacher, tries 25 arrangements and keeps the best, and highlights every change.

![Manage substitutions](screenshots/manage-substitutes.png)

## Highlights
- **Sign in with any Google account.** Each admin's data lives in a Google Sheet in their own Drive, so I never hold anyone's data.
- **Share link:** anyone can view timetables and download class-wise PDFs, no login.
- **Teacher invite link:** teachers enter their own subjects and availability, and the admin approves each one.
- **Best-of-40 generator:** scores up to 40 candidate timetables and keeps the best. Reproducible from a seed.
- **Linked elective subjects** scheduled in the same period.

Tested on a demo school of **64 teachers, 8 subjects and 48 classes**: **0 study periods and 0 proxy periods.**

## Screens

<table>
  <tr>
    <td><img src="screenshots/login-screen.png" alt="Sign in with Google" width="100%"><br>Sign in with Google</td>
    <td><img src="screenshots/home.png" alt="Home" width="100%"><br>Home: Update Details, Generate Master Timetable, View Timetables, Manage Substitutions, Share</td>
  </tr>
  <tr>
    <td><img src="screenshots/update-details.png" alt="Update Details" width="100%"><br>Update Details: manage teachers, classes and timings, or load the defaults, 1A to 12D, P1 to P8 and CCA</td>
    <td><img src="screenshots/manage-teachers.png" alt="Teachers" width="100%"><br>Teachers: invite link and teacher list</td>
  </tr>
  <tr>
    <td><img src="screenshots/manage-classes.png" alt="Classes" width="100%"><br>Classes</td>
    <td><img src="screenshots/manage-class-timing.png" alt="Class timings" width="100%"><br>Class timings: fixed periods like CCA, and regular periods</td>
  </tr>
  <tr>
    <td><img src="screenshots/view-timetables.png" alt="View timetables" width="100%"><br>View timetables: by class or teacher, master or substituted</td>
    <td><img src="screenshots/pdf-preview.png" alt="PDF export" width="100%"><br>PDF export: a clean class-wise PDF</td>
  </tr>
  <tr>
    <td><img src="screenshots/share-page.png" alt="Share" width="100%"><br>Share: turn public sharing on or off and copy the read-only link</td>
    <td></td>
  </tr>
</table>

## Run it

Requires **Node 24.x**. Core data lives in a Google Sheet in the admin's own Drive; on first login the app creates **"Timetable Generator Data"** with all tabs and headers and reuses it afterwards.

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values:
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: OAuth Web client credentials.
   - `AUTH_SECRET`: random value, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
   - `GOOGLE_API_KEY`: restricted to the Google Sheets API, used by the public viewer at `/v/<sheet-id>`.
   - `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`): free Upstash Redis store for teacher invites and the Pending review queue. Without these, the app still works and invite pages show a friendly message.
3. `npm run dev` — open http://localhost:3000.

One-time Google Cloud setup: create/select a project, enable **Google Sheets API** and **Google Drive API**, configure the OAuth consent screen (External, production, `.../auth/drive.file` plus openid/email/profile), create an OAuth client ID (Web application) with redirect URIs `http://localhost:3000/api/auth/callback/google` and `https://<your-app>.vercel.app/api/auth/callback/google`, and create an API key restricted to the Sheets API.

Deploy to Vercel: `vercel login`, `vercel link`, `vercel deploy --prod`; add every variable above in Vercel → Settings → Environment Variables (Production and Preview) and add the production callback URI to the OAuth client.

Other scripts:

```
npm run build          # production build
npm run test:lib       # sheet-row <-> SchoolData mapping
npm run test:setup     # default classes/periods + sheet reuse
npm run test:fixed     # fixed periods
npm run test:isolation # per-sheet cache keying
npm run test:e2e       # Playwright tests
npm run demo           # scheduler comparison + clash check on a synthetic school
```

Next.js · TypeScript · Vercel · Google Sheets API

## License
MIT

*Solo project by Omar Zain Hassan.*
