# RaveOS: progress journal

Add only. Never delete an older entry.

## 2026-12-30 15:31 | Go-live planning
- Read `PROMPT-GO-LIVE.md` and checked its findings against the code. No code changed, no backend started, no database contacted.
- Compared copies: `Stage` is the one to use. `D:\S-complet\Stage` is older, with no Git history.
- Checked GitHub: `raveos` is not publicly visible, and the current secrets are not in its history. `raveos-showcase` is public.
- Found 9 problems that the prompt did not list (N1 to N9 in `STEPS.md`).
- Omar decided the order: fixes, then front end, then deployment.
- Wrote drafts of `STEPS.md` and `ARCHITECTURE.md`. They are local and not committed.
- Next: Omar answers D1 to D8 and approves the plan, then step 1.1.

## 2026-12-30 15:47 | Go-live planning: decisions
- Omar answered D1 to D8 and approved the plan. Answers are in section 2 of `STEPS.md`.
- Added step 1.9 (artist requests through WhatsApp) and moved the WhatsApp number to step 3.7, after deployment.
- `docs/` stays in the private repo.
- Added "Start here" to `STEPS.md` so a new chat can begin alone. Steps 1.1 to 1.9 need no answer from Omar.
- Tested Git access to the private repo with a trial push that sent nothing: it works.
- Still no code changed and nothing committed.
- Next: step 1.1.

## 2026-12-30 15:56 | Part 1, step 1.1 Safe start
- Before starting: no open pull request, no branch other than `main`, no empty file in either repo. Two empty folders exist only on the PC (`frontend/src/pages/registrations`, `scripts/deck`); Git does not see them.
- Local MongoDB in Docker, `.env.local` created with random secrets, start script refuses any database that is not on this PC (N1).
- `application-local.yml` cleaned, moved to `config/`, and excluded from the build (N2). Its old values all remain in `.env`.
- Searched the whole Git history and the new docs for the current secrets: none found.
- Checked: the old build packed the secrets file and the new one does not. A remote address is refused. The application started on an empty local database, connected only to `127.0.0.1:27018`, and the admin login worked.
- For Omar: `REPLACE-SECRETS.md`. Database password and JWT secret now, admin password after 1.10.
- Pull request 1: https://github.com/aggniomar/raveos/compare/main...chore/safe-start
  - Title: Use a local database for development
  - Text: Starting the project used the live database. The start script now runs on a local MongoDB in Docker and refuses any other address unless `-Live` is given. The personal settings file is no longer packed in the build. Tested: guard script tests, a start on an empty database, and the content of the built jar.
- Next: step 1.2.

## 2026-12-30 16:02 | Part 1, step 1.2 Tests and automatic checks
- Backend: JUnit on a real MongoDB in Docker, 2 tests. Frontend: Vitest, Testing Library and ESLint, 13 tests. All pass on the PC.
- ESLint shows 14 warnings about effect dependencies in old pages. They do not block; each page is cleaned when it is rebuilt in Part 2.
- GitHub Actions: `ci.yml` and `security.yml`, on every push. Secret scan of the whole history: nothing found.
- The package check blocks only critical alerts in the packages the site uses. Step 1.3 makes it stricter, once the upgrades are done.
- Azure, read only: the subscription allows Germany West Central, Austria East, Spain Central, Belgium Central and Denmark East. Container Apps exists in the first four. The service is not switched on yet for the subscription (`Microsoft.App` is "NotRegistered"): step 3.1 does it after Omar's yes. Nothing was created.
- Pull request 2, after number 1: https://github.com/aggniomar/raveos/compare/main...chore/ci
  - Title: Add tests and automatic checks
  - Text: Adds the first backend and frontend tests, lint, and two GitHub workflows that run on every push: build, tests, lint, secret scan and package alerts. Tested: every command of the workflows was run on the PC.
