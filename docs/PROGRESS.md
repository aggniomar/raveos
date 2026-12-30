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

## 2026-12-30 16:11 | Part 1, step 1.2 confirmed, step 1.3 Spring Boot
- Step 1.2 check done on GitHub: a test broken on purpose turned the checks red, and the normal branch is green. The temporary branch `check/broken-test` was deleted.
- 29 new tests record login, roles (19 routes, 6 kinds of visitor) and events before the upgrade. Backend total: 31.
- Spring Boot 3.3.13 to 3.5.16, 4.1.4, then 4.2.1. All 31 tests pass on each one. Two breaks found and fixed, see `EXPLANATION.md`.
- Real start on the local database: login, dashboard, image upload and the 5 MB limit all work.
- The security workflow now also scans the Java packages. One accepted alert (JWT library, encrypted tokens only, no fix published), valid until 31 March 2027.
- Pull request 3, after number 2: https://github.com/aggniomar/raveos/compare/main...chore/spring-boot
  - Title: Upgrade to Spring Boot 4.2
  - Text: Spring Boot 3.3 no longer gets free updates. Adds tests for login, roles and events first, then upgrades to 4.2.1. Adjusts the renamed database settings and keeps optional yes/no fields optional. Tested: 31 tests, and a real start with login and upload.

## 2026-12-30 16:12 | Part 1, step 1.3 Frontend packages, step 1.3 done
- Vite 5 to 8, React Router 6 to 7, Vitest 5, and the small updates of the other packages. React stays on 18: nothing requires 19.
- `npm audit`: 8 alerts before, 0 now. 13 tests, lint and build pass.
- Pull request 4, after number 3: https://github.com/aggniomar/raveos/compare/main...chore/frontend-deps
  - Title: Upgrade the frontend packages
  - Text: Moves to Vite 8 and React Router 7 and clears every npm security alert. The security check now blocks high and critical alerts. Tested: 13 tests, lint, build and npm audit.
- Next: step 1.4.

## 2026-12-30 16:17 | Part 1, step 1.4 Nights after midnight and Morocco time
- Omar merged `chore/ci` into `main` as pull request #1. It contained `chore/safe-start`, so steps 1.1 and 1.2 are both in `main` and pull request 1 of this journal is not needed.
- One shared rule for the start and end of an event, used by events, artists, equipment, dashboard, public list and screens.
- Found: Morocco is on GMT all year since 20 September 2026, and the Java on this PC does not know it. The application corrects this itself.
- Found and fixed: saved dates depended on the computer's time zone and would have moved by one day on Azure. Older records are still read correctly.
- Tests: 57 backend, 22 frontend, all pass. The three checks of the step each have a test.
- Checked in a browser on the local database: a 22:00 to 05:00 event saved from the form, equipment shown as taken until 05:00 the next day, and a night dated yesterday but still running stayed on the public list.
- Choice: two events on the same date still cannot share the same equipment, even at different hours, as before.
- Known and not changed: moving an event to another time does not check again whether its artists are free. Only a booking does.
- Pull request 5, after `chore/spring-boot` and `chore/frontend-deps`: https://github.com/aggniomar/raveos/compare/main...fix/night-events
  - Title: Accept nights that end after midnight
  - Text: An end time earlier than the start now means the next day, everywhere: artist clashes, equipment, dashboard and the public list. Uses one Morocco clock and saves dates in GMT, so they cannot move by a day on another server. Tested: 57 backend and 22 frontend tests, and the form in a browser.
- Next: step 1.5.
