# ttgen — checkpoint

Last updated: 2026-12-14 (C0 start)
Current checkpoint: C0
Production URL: (pending — Vercel token invalid, see Blockers)
Repo: (pending)

## Status
| # | Checkpoint | Status | Commit |
|---|---|---|---|
| C0 | Preflight, repo, Vercel, ask owner | IN PROGRESS | |
| C1 | App foundation and auth | TODO | |
| C2 | Data layer | TODO | |
| C3 | Admin pages: teachers, classes, periods | TODO | |
| C4 | Generate and substitutions | TODO | |
| C5 | Views, CSV, PDF | TODO | |
| C6 | Teacher invite and Pending | TODO | |
| C7 | Share and viewer | TODO | |
| C8 | Env, deploy, smoke test | TODO | |
| C9 | Wrap-up | TODO | |

Status values: TODO, IN PROGRESS, DONE, BLOCKED.

## Manual steps remaining for the owner
1. Google Cloud Console → create/select a project → enable Google Sheets API and Google Drive API.
2. OAuth consent screen: External, app name "ttgen", your email as support/developer contact, scopes: only `.../auth/drive.file` (plus openid/email/profile). Set Publishing status = In production (stops refresh tokens expiring after 7 days).
3. Credentials → Create OAuth client ID → Web application. Authorized redirect URIs: `<PRODUCTION_URL>/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/google`. Copy Client ID and Client secret.
4. Credentials → Create API key, restrict it to the Google Sheets API. Copy it.
5. Put these in `.env.local` in this folder: `GOOGLE_CLIENT_ID=`, `GOOGLE_CLIENT_SECRET=`, `GOOGLE_API_KEY=`, `ADMIN_EMAIL=<your Google account email>`.
6. Vercel: run `vercel login` (the saved CLI token is invalid). Then the app can be linked/deployed.
7. Redis (only if not created): Vercel dashboard → Storage → create Upstash Redis (free) → connect to `ttgen` project. Or paste REST URL/token into `.env.local` as `KV_REST_API_URL`, `KV_REST_API_TOKEN`.

## Decisions
- Vercel CLI token is invalid (`vercel whoami` fails). Deferred all Vercel link/deploy/integration steps to owner; built and verified everything locally with `npm run build`.

## Blockers
- Vercel auth: `Error: The specified token is not valid. Use vercel login`. Tried `vercel whoami`. Owner must run `vercel login`.

## Log
- 2026-12-14: C0 start. Verified node 24, npm 11, git 2.55, gh authed (ozain612), vercel auth INVALID. lib/ present (types, scheduler, substitution, demo).

## How to resume after a crash
Run the same command again from this folder. It reads this file and continues from the first checkpoint that is not DONE.
