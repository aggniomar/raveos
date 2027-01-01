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

## 2026-12-30 16:44 | Part 1, step 1.5 Security, login and uploads
- Pull requests #1 to #4 are merged: `main` holds steps 1.1 to 1.4.
- Done: every point of step 1.5. What changed is in `EXPLANATION.md`, how it works in `ARCHITECTURE.md`.
- Tests: 133 backend, 31 frontend, all pass. Lint has no error (the 14 old warnings remain) and the build works. GitHub checks are green for `fix/auth`.
- Checked on the running application, local database: public pages without login, a visitor sent to login and then back to the page they wanted, the artist form without photo, a real picture accepted, a fake one refused, a customer refused. After an administrator reset the password, the open session ended and the site signed out.
- Not checked: the real Cloudinary (needs an account, Part 3), and the change password form by hand in the browser.
- **Git:** `fix/auth` is pushed. `fix/uploads` is committed on the PC but was not pushed when this was written. Push it before opening pull request 7.
- Left in the local test database only: the account `check15@example.test`, and two tiny test pictures in `backend/uploads`. Safe to delete.
- New settings: `UPLOAD_STORAGE` and `CLOUDINARY_*`, in `.env.example`.
- Good to know: people signed in before this version must sign in once more.
- Tip: `mvnw test -DforkCount=4 -DreuseForks=true` runs the backend tests in about 30 seconds. Docker must be running.
- The design for steps 1.6 to 1.9 is now written under each step in `STEPS.md`.
- Question for Omar, not decided: put a private trial online with fake data (3.1 to 3.4) before Part 2, then the front end, then the public launch. Hosting problems would show up earlier. `STEPS.md` keeps the current order until Omar says yes.
- Pull request 6: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...fix/auth?quick_pull=1&title=Secure%20sessions%20and%20login%2C%20open%20the%20public%20pages&body=Old%20or%20invalid%20tokens%20now%20sign%20the%20user%20out%20cleanly%2C%20and%20a%20password%20change%20or%20deactivation%20ends%20every%20open%20session.%20Login%20attempts%20are%20limited%20and%20the%20message%20is%20always%20the%20same.%20Visitors%20can%20see%20events%20and%20artists%20without%20an%20account%2C%20with%20public%20information%20only.%20The%20open%20staff%20sign-up%20route%20is%20removed.%20Adds%20a%20change%20password%20form%20and%20a%20test%20for%20every%20route%20and%20role.%20Tested%3A%20122%20backend%20and%2031%20frontend%20tests%2C%20and%20the%20pages%20in%20a%20browser.)
- Pull request 7, after number 6 and after the push: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...fix/uploads?quick_pull=1&title=Check%20uploaded%20pictures%20and%20prepare%20online%20storage&body=Only%20administrators%2C%20managers%20and%20artists%20can%20upload%2C%2040%20pictures%20per%20hour.%20The%20server%20checks%20the%20real%20content%20of%20the%20file.%20Pictures%20are%20kept%20on%20the%20disk%20for%20development%20and%20can%20go%20to%20Cloudinary%20online%20with%20a%20setting.%20The%20artist%20application%20no%20longer%20asks%20for%20a%20photo%3A%20it%20is%20added%20after%20approval.%20Tested%3A%20133%20backend%20and%2031%20frontend%20tests%2C%20and%20uploads%20on%20the%20running%20application.)
- Next: step 1.6, on a new branch `fix/personal-data` started from `fix/uploads`.

## 2026-12-30 16:54 | Part 1, step 1.6 Personal data
- Pull requests #5 and #6 are merged: `main` holds steps 1.1 to 1.5. Branch `fix/personal-data` starts from it.
- Done: every point of step 1.6. What changed is in `EXPLANATION.md`, how it works in `ARCHITECTURE.md`.
- Tests: 147 backend, 33 frontend, all pass. The new tests failed before the fix. Lint has no error (the 14 old warnings remain) and the build works.
- Checked on the running application, local database: an artist with a real picture was exported then deleted, and the picture, session and name in the activity list were gone. The erase dates exist in the database. Users page, account page and privacy policy seen in a browser. The test accounts were removed.
- Also fixed: people who applied as artists could read the email of the colleague who decided.
- Also added: replacing a picture or removing a listing deletes the old picture.
- Not checked: deleting a picture on the real Cloudinary (needs an account, Part 3).
- Known and not changed: a picture uploaded but never saved in a profile stays in the storage.
- For the live database: the first start of this version erases activity older than one year, and tickets and artist requests older than five years. Tickets bought before this version are not linked to an account, so export and deletion do not find them.
- To confirm at step 3.7: the privacy policy gives `privacy@raveos.com` as contact. Nobody has checked that this address exists.
- Pull request 8: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...fix/personal-data?quick_pull=1&title=Protect%20personal%20data%20and%20keep%20the%20privacy%20promises&body=Tickets%20now%20belong%20to%20an%20account%20and%20not%20to%20an%20email%2C%20so%20taking%20an%20old%20email%20shows%20nothing.%20Only%20an%20administrator%20can%20change%20an%20email.%20The%20data%20export%20and%20the%20account%20deletion%20also%20cover%20the%20artist%20application%2C%20listing%20and%20picture.%20The%20database%20erases%20activity%20after%20one%20year%2C%20and%20tickets%20and%20artist%20requests%20after%20five.%20The%20Users%20page%20shows%20deletion%20requests%20first%2C%20with%20their%20date%20limit.%20The%20privacy%20policy%20matches%20all%20this.%20Tested%3A%20147%20backend%20and%2033%20frontend%20tests%2C%20and%20the%20running%20application.)
- Next: step 1.7, on a new branch `fix/capacity-and-data` started from `fix/personal-data`.

## 2026-12-30 17:20 | Part 1, step 1.7 Correct counts, prices and speed
- Pull request #7 (step 1.6) is merged: `main` holds steps 1.1 to 1.6. Branch `fix/capacity-and-data` starts from it.
- Done: every point of step 1.7, and N8 (unknown ticket type). What changed is in `EXPLANATION.md`, how it works in `ARCHITECTURE.md`.
- Tests: 200 backend, 46 frontend, all pass. The new tests failed before the fix. 50 simultaneous requests for the last seat give exactly 1 ticket. Lint has no error (14 warnings, as before) and the build works.
- Checked in a browser on the local database: public prices and "not on sale yet", ticket pages and search, deleting an event with tickets refused, cancelling an event (30 tickets cancelled, 0 seats taken), empty prices in the event form, users, activity, bookings and dashboard. The check data was removed.
- Not checked by hand in the browser, only by tests: moving a ticket to another event, and the artist request pages with real requests.
- For the live database: events that already received the invented 25/45/90 prices keep them. Correct them by hand, or remove them with the demo data. Old events get their seat count the first time it is needed. The indexes are created at the first start.
- Known and not changed: setting a cancelled event back to planned or confirmed does not bring its tickets back. A free type next to paid ones shows "From 0 DH" on the event card.
- Pull request: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...fix/capacity-and-data?quick_pull=1&title=Correct%20seat%20counts%2C%20prices%20and%20long%20lists&body=Seats%20are%20reserved%20in%20one%20database%20operation%2C%20so%20the%20last%20seat%20cannot%20be%20sold%20twice.%20Moving%20a%20ticket%20corrects%20both%20events%2C%20cancelling%20an%20event%20cancels%20its%20tickets%2C%20and%20an%20event%20with%20tickets%20cannot%20be%20deleted.%20No%20more%20invented%20prices%3A%20an%20empty%20price%20means%20not%20on%20sale.%20Unknown%20ticket%20types%20are%20refused.%20Amounts%20are%20in%20dirhams%20everywhere.%20Tickets%2C%20users%2C%20artist%20requests%20and%20activity%20load%20page%20by%20page.%20Tested%3A%20200%20backend%20and%2046%20frontend%20tests%2C%20and%20the%20running%20application.)
- Next: step 1.8, on a new branch `feat/reservation-api` started from `fix/capacity-and-data`.

## 2026-12-30 17:34 | Part 1, step 1.8 WhatsApp booking
- Pull request #8 (step 1.7) is merged: `main` holds steps 1.1 to 1.7. `feat/reservation-api` starts from it, and `feat/reservation-pages` starts from `feat/reservation-api`.
- Done: every point of step 1.8. What changed is in `EXPLANATION.md`, how it works in `ARCHITECTURE.md`.
- Tests: 272 backend, 64 frontend, all pass. The new tests failed before the code was written. Lint has no error and 15 warnings: the 14 old ones and one of the same kind on the new Reservations page. The build works.
- Checked in a browser on the local database, with a fake number: form on a phone size, summary, double click (one reservation), blocked WhatsApp window, page loaded again, expired hold, late confirmation refused then accepted, cancel, a group of 4 let in as 3 then 1. The check data was removed.
- Not checked: WhatsApp really opening. The window was replaced during the check, so nothing was sent to WhatsApp. The empty number is covered by tests only. Real phones come at step 3.7.
- Decided while building: a hold is also released when someone opens a public event page, or a full night would stay "Sold out" with nobody able to reserve. A group partly inside when its event is cancelled becomes USED.
- Changed: ticket figures now count people, and the revenue leaves out reservations that are not confirmed.
- Known and not changed: staff can admit a confirmed reservation on any day. The screen shows the event and its date.
- New setting: `WHATSAPP_NUMBER`, empty, in `.env.example`.
- Pull request 1: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...feat/reservation-api?quick_pull=1&title=Add%20seat%20reservations%20with%20a%20WhatsApp%20message&body=Visitors%20can%20reserve%20up%20to%206%20seats%20without%20an%20account.%20The%20server%20calculates%20the%20price%2C%20holds%20the%20seats%20for%2024%20hours%20and%20gives%20a%20random%20reference%20and%20a%20WhatsApp%20link.%20Staff%20can%20confirm%2C%20cancel%20and%20admit%20people%20in%20several%20groups.%20Expired%20holds%20free%20their%20seats%20without%20a%20timer.%20The%20old%20public%20ticket%20route%20is%20removed.%20Tested%3A%20272%20backend%20tests%2C%20including%20simultaneous%20requests.)
- Pull request 2, after number 1 is merged: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...feat/reservation-pages?quick_pull=1&title=Add%20the%20reservation%20pages%20for%20visitors%20and%20staff&body=Visitors%20choose%20a%20ticket%2C%20fill%20in%20a%20form%2C%20check%20a%20summary%20and%20open%20WhatsApp.%20The%20reference%20stays%20on%20a%20page%20with%20a%20button%20to%20open%20WhatsApp%20again.%20Staff%20get%20a%20Reservations%20page%20to%20search%2C%20confirm%2C%20cancel%20and%20admit.%20The%20privacy%20policy%20covers%20the%20new%20form%20and%20WhatsApp.%20Merge%20after%20the%20reservation%20API.%20Tested%3A%2064%20frontend%20tests%2C%20and%20the%20full%20path%20in%20a%20browser.)
- Next: step 1.9, on a new branch `feat/artist-request-whatsapp` started from `feat/reservation-pages`.

## 2026-12-30 17:57 | Part 1, step 1.9 Artist requests through WhatsApp
- Pull requests #9 and #10 (step 1.8) are merged: `main` holds steps 1.1 to 1.8. Branch `feat/artist-request-whatsapp` starts from it.
- Done: every point of step 1.9. What changed is in `EXPLANATION.md`, how it works in `ARCHITECTURE.md`.
- Tests: 280 backend, 70 frontend, all pass. The new tests failed before the code was written. Lint has no error (15 warnings, as before) and the build works.
- Checked in a browser on the local database, with a fake number: form on a phone size, double click (one request), reference and message, request list, staff confirm it, and the link is gone after that. The check data was removed.
- Not checked: WhatsApp really opening. Real phones come at step 3.7. The empty number is covered by tests only.
- Decided while building: WhatsApp opens only when the customer presses the button, not by itself as for tickets. This follows the text of the step and cannot be blocked.
- Known and not changed: staff cannot search artist requests by reference, they look in the list, newest first. If a customer types a phone number as the place, it is in the message.
- Pull request: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...feat/artist-request-whatsapp?quick_pull=1&title=Send%20artist%20requests%20through%20WhatsApp&body=An%20artist%20request%20is%20saved%20first%20with%20a%20reference%2C%20then%20a%20button%20opens%20WhatsApp%20with%20the%20artist%2C%20date%2C%20place%20and%20reference%20already%20written.%20No%20email%20or%20phone%20number%20is%20added%20to%20the%20message.%20The%20customer%20can%20open%20it%20again%20from%20the%20request%20list%20until%20the%20team%20answers%2C%20and%20staff%20see%20the%20reference%20on%20the%20Bookings%20page.%20Limit%20of%2010%20requests%20per%20day%20for%20one%20account.%20Tested%3A%20280%20backend%20and%2070%20frontend%20tests%2C%20and%20the%20full%20path%20in%20a%20browser.)
- Next: step 1.10, on a new branch `chore/remove-demo-data` started from `feat/artist-request-whatsapp`. It has a STOP before anything is deleted from the live database.

## 2026-12-30 18:08 | Part 1, step 1.10 Remove demo data (code part)
- Pull request of step 1.9 (`feat/artist-request-whatsapp`) is not merged yet. Branch `chore/remove-demo-data` starts from it, so merge 1.9 first.
- Done in the code: the demo seeder, the five other startup writers, the stock photos, and the manager and staff accounts are removed. What changed is in `EXPLANATION.md`.
- Also fixed: the first administrator came back after an email change, empty dashboard charts, "— artists ready" with no artist, and the price of 500 suggested in the artist application.
- **Not done: the live database.** The address in `.env` does not exist any more: the router and Google both answer "non-existent domain". So its content was not listed, no backup was made, and nothing was deleted. Omar must look in https://cloud.mongodb.com whether the cluster is paused, deleted or renamed.
- When it answers again: list each collection, export a backup outside Git (for example `D:\RAVE LIVE\_backup`), show Omar, then **STOP** until his yes.
- Tests: 283 backend, 74 frontend, all pass. The tests for the startup writers, the administrator, the photos, the dashboard and the price failed before the fix. Lint has no error (15 warnings, as before) and the build works.
- Checked on the running application with an empty local database: the first start creates one administrator and nothing else, 15 pages open without outside images or broken values, a night and an artist without photos show the logo, and a restart leaves the data identical. The check database was removed.
- `MANAGER_*`, `STAFF_*` and `SEED_DEMO_DATA` in `.env` and `.env.local` are now ignored. The lines can be deleted.
- Pull request, after the one of step 1.9: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...chore/remove-demo-data?quick_pull=1&title=Remove%20the%20demo%20data&body=The%20six%20classes%20that%20wrote%20demo%20data%20at%20startup%20are%20gone%2C%20with%20the%20stock%20photos%20and%20the%20manager%20and%20staff%20accounts%20from%20the%20settings.%20Only%20the%20first%20administrator%20is%20created%2C%20and%20only%20when%20there%20is%20none.%20An%20artist%20or%20a%20night%20without%20a%20photo%20shows%20the%20club%27s%20logo.%20The%20dashboard%20explains%20itself%20when%20it%20is%20empty.%20A%20restart%20changes%20nothing%20in%20the%20database.%20Tested%3A%20283%20backend%20and%2074%20frontend%20tests%2C%20and%20every%20main%20page%20on%20an%20empty%20database.%20The%20live%20database%20is%20not%20touched.)
- Next: the live part of 1.10 once Omar has checked the cluster. Then step 1.11.

## 2026-12-30 18:17 | Part 1, steps 1.9 and 1.10 merged
- Pull requests #11 (step 1.9) and #12 (step 1.10, code part) are merged: `main` holds steps 1.1 to 1.9 and the code part of 1.10. Nothing is missing.
- Still open: the live database part of 1.10. Omar looks in Atlas whether the cluster is paused, deleted or renamed.
- Next: that live part, then step 1.11, on a new branch started from `main`.

## 2026-12-30 18:28 | Part 1, step 1.10 live database listed and backed up
- The Atlas cluster is running again at the same address, with its data. Atlas showed "No mesh address found" when Connect was pressed while the cluster was still being created.
- Content (128 records): 11 users, 6 artists, 9 events, 8 equipment, 11 bookings, 15 tickets, 2 artist requests, 1 artist application, 64 activities, 1 demo marker.
- Demo data: all artists, events, equipment and bookings, and 13 tickets come from the demo seeder. The other 2 tickets, the artist requests and the application are tests made by hand in September 2026.
- Two pieces of equipment have uploaded pictures. The files are in `Stage/uploads` and are not touched.
- Proposed: delete everything except the first administrator account.
- Backup: `D:\RAVE LIVE\_backup`, outside Git, restored in the local database as a test: 128 of 128 records. It holds accounts and password hashes, so do not share it.
- **Nothing deleted yet. STOP:** waiting for Omar's yes.

## 2026-12-30 18:42 | Part 1, step 1.10 done
- Omar said yes. Deleted from the live database: 127 records, all collections. Only the RaveOS Admin account is left, unchanged. Omar keeps it as his own.
- Checked before: the content was still the same as in the backup. Checked after: 1 user, every other collection empty.
- Not done: the new version was not started on the live database. That comes in Part 3.
- Still for Omar, before step 3.3: the three secrets in `REPLACE-SECRETS.md`. The admin account still has its old, exposed password.
- Pull request: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...docs/close-step-1.10?quick_pull=1&title=Close%20step%201.10&body=The%20live%20database%20is%20backed%20up%20outside%20Git%20and%20cleaned.%20Only%20the%20first%20administrator%20account%20is%20left.%20Only%20the%20docs%20change.)
- Next: step 1.11, on a new branch started from `main`.

## 2026-12-30 18:52 | Exposed secrets, two of three replaced
- Omar asked for it. New random JWT secret and admin password, written in `.env` only. No value was shown or logged.
- Checked: the new admin password matches the live account, the old one does not. Not checked: a real sign-in on the live database, since the application was not started on it.
- Still open: the database password of `raveos_admin`. Omar generates it in Atlas, then `.env` is updated and the connection tested.
- Seen in Atlas, not changed: the access list allows every address (`0.0.0.0/0`), and a second database user with full rights exists, `agomar044_db_user`. To review in Part 3.

## 2026-12-30 18:56 | Exposed secrets, all three replaced
- Omar generated the new database password in Atlas. It was moved into `.env` without being shown, and the connection works. The old password is refused.
- All of `REPLACE-SECRETS.md` is done, except deleting the old zip files (`D:\S-complet.zip`, `D:\thiis.zip`). Their secrets no longer work.
- Next: step 1.11.

## 2026-12-30 19:27 | Part 1, step 1.11 review done, waiting for Omar
- Pull request #13 is merged, but without the last commit of its branch, "Record the replaced secrets". It is now in `fix/part-1-review`, which starts from `main`.
- Reviewed: the backend services and rules, and the main pages. Five problems found and fixed, each with a test that failed first. The list is in `EXPLANATION.md`.
- Tests: 288 backend, 75 frontend and the start script guard, all pass. Lint has no error and the same 15 warnings. The build works. `npm audit` finds nothing.
- Checked in a browser on the local database: reservation of 4 on a phone size with a double click (one saved), confirm, let in 3 then 1, and the new cancel question. The check data was removed.
- Not checked: the live database, and WhatsApp itself (no number until 3.7).
- Added to later steps: Atlas access (3.5) and the email of the privacy policy (3.7). The `raveclub.ma` links (D4) are still in the pages and change with the content in Part 2.
- Pull request: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...fix/part-1-review?quick_pull=1&title=Close%20Part%201%3A%20final%20review&body=The%20final%20review%20of%20Part%201%20found%20five%20problems.%20Each%20has%20a%20test%20that%20failed%20before%20the%20fix.%0A%0A-%20An%20event%20can%20no%20longer%20move%20to%20a%20night%20when%20its%20artist%20plays%20elsewhere.%0A-%20The%20last%20active%20administrator%20keeps%20the%20role.%0A-%20A%20refused%20reservation%20no%20longer%20counts%20towards%20the%20limit%20of%20a%20phone.%0A-%20Cancelling%20an%20event%20from%20its%20form%20asks%20first.%0A-%20A%20password%20that%20is%20too%20long%20gives%20a%20clear%20message.%0A%0AAlso%20adds%20the%20note%20about%20the%20replaced%20secrets%2C%20which%20missed%20pull%20request%2013%2C%20and%20updates%20the%20docs.%0A%0ATested%3A%20288%20backend%20and%2075%20frontend%20tests%2C%20and%20the%20reservation%20path%20in%20a%20browser.)
- **STOP:** Omar tries the application locally and approves Part 1. Then step 2.1.

## 2026-12-30 19:38 | Part 1 approved
- Omar approved Part 1. Step 1.11 is closed.
- Pull request #14 is merged, with its last commit: `main` holds all of Part 1.
- Pull request, docs only: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...docs/part-1-approved?quick_pull=1&title=Part%201%20approved&body=Omar%20approved%20Part%201.%20The%20plan%20now%20points%20to%20step%202.1.%20Only%20the%20docs%20change.)
- Next: step 2.1 (content), in a new chat. Needed from Omar: any extra photos the club may use, and a Superdesign sign-in if it asks. If the docs pull request above is not merged yet, start the next branch from `docs/part-1-approved`.

### 2026-12-30 20:05: Part 2 preparation, visual mockups

- Deleted the leftover branch `docs/close-step-1.10`, locally and on GitHub. Its change was already in `main`.
- Omar does not like the current look, icons and sliding effects. He wants glassmorphism, minimalist, professional, related to the club.
- Made 22 mockups (front page also on phone). They are in `D:\RAVE LIVE\mockups`, outside Git. They show the style only: small texts and people are invented.
- Step 2.1 is not started. Next: Omar approves or corrects the style.

## 2026-12-30 20:25 | Part 2 workflow
- Omar approved the mockup style. Saved in `DESIGN.md`.
- Part 2 now runs one step per chat. Omar approved 2.2, 2.4 and 2.7 in advance. Rules in `STEPS.md` section 0 and in `D:\RAVE LIVE\WORKFLOW.md`, outside Git.
- Only docs changed, so the test suites were not run.
- Pull request: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...docs/part-2-workflow?quick_pull=1&title=Prepare%20Part%202&body=Saves%20the%20approved%20look%20and%20updates%20the%20plan%20of%20Part%202.%20Only%20the%20docs%20change.)
- Next: step 2.1, in a new chat. If the pull request above is not merged yet, start the branch from `docs/part-2-workflow`.

## 2026-12-30 20:45 | Part 2, step 2.1 content done
- Pull request #16 is merged. Branch `feat/content` starts from it.
- New: `docs/CONTENT.md` (texts and photos of each public page, their origin, what was left out) and the texts in English and French in `frontend/src/content`. The pages do not use them yet: steps 2.3 to 2.5.
- Decisions: texts of the club only shortened. No statistics, testimonials, partner logos, podcast or past dates: nothing proves them. Phone, email and address stay hidden until step 3.7.
- Found: many photos are not the club's (two other festivals by name, a photo marked "2016 Mauricio Santana", template conference photos). The crowd and DJ photos that are kept have no proven origin: atmosphere only, to confirm before the link is shared.
- Found: `rave.ma` (D4) looks like another organisation. No website is linked until Omar confirms.
- The archived copy of `raveclub.ma` could not be read: the archive refused the visit.
- Tests: 78 frontend tests pass, 3 of them new. Lint has no error and the same 15 warnings, the build works. The backend did not change, so its tests were not run. Nothing to see in a browser yet.
- Pull request: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...feat/content?quick_pull=1&title=Content%20of%20the%20public%20pages&body=Step%202.1.%20The%20texts%20of%20the%20public%20pages%20in%20English%20and%20French%2C%20and%20the%20list%20of%20photos%20for%20each%20page.%0A%0A-%20Texts%20in%20frontend%2Fsrc%2Fcontent%2C%20one%20group%20per%20page.%20A%20test%20checks%20that%20both%20languages%20have%20the%20same%20texts.%0A-%20docs%2FCONTENT.md%20lists%20the%20texts%20and%20photos%20of%20each%20page%2C%20their%20origin%2C%20what%20was%20left%20out%20and%20why.%0A-%20Left%20out%3A%20statistics%2C%20testimonials%2C%20partner%20logos%20and%20photos%20that%20are%20not%20proven%20to%20be%20the%20club%27s.%0A%0AThe%20pages%20do%20not%20change%20yet.%20Tested%3A%20frontend%20tests%2C%20lint%20and%20build.)
- Next: step 2.2, front page design, in a new chat. Start the branch from `feat/content` if its pull request is not merged. Use the `home` texts and the photos listed in `CONTENT.md`. The logo file is black: a white version is needed.

## 2026-12-30 21:06 | Part 2, step 2.2 front page design done
- Branch `feat/front-page-design`, started from `feat/content` because the pull request of step 2.1 was not merged yet. Merge 2.1 first.
- New: `docs/design/front-page.html` (English), `front-page-fr.html` (French) and `front-page.css`. They open directly in a browser. The exact values are in `DESIGN.md`. White logo: `frontend/public/logo-white.webp`.
- Checked against `DESIGN.md` (approved in advance): next night and Reserve are visible without scrolling at 320x568, 375x667, 390x844, 820x1180, 839x534, 1024x768, 1280x720, 1440x900 and 1920x1080. No sideways scrolling at the sizes where it was measured.
- Contrast: the title was too weak over the stage light at first. A shade now follows the title: at least 4.7 to 1 at the seven sizes measured. Text on glass: 4.67 to 1, calculated over a white photo.
- Also checked: phone menu, closing it with Escape, and the states without a night and with an error. Not checked: Safari, a real phone, a phone held sideways (Reserve may need scrolling there), and the settings for less transparency and less motion.
- Screenshots: `D:\RAVE LIVE\mockups\front-page-design`, outside Git.
- The night, its place and its price on the page are samples. The photos still have no proven origin (`CONTENT.md`).
- Tests: 78 frontend tests pass, lint has no error and the same 15 warnings, the build works. The backend did not change, so its tests were not run.
- Pull request: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...feat/front-page-design?quick_pull=1&title=Front%20page%20design&body=Step%202.2.%20The%20design%20of%20the%20front%20page%2C%20as%20a%20real%20page%3A%20open%20docs%2Fdesign%2Ffront-page.html%20in%20a%20browser.%0A%0A-%20The%20next%20night%20and%20Reserve%20are%20visible%20without%20scrolling%2C%20on%20phone%20and%20desktop.%0A-%20docs%2FDESIGN.md%20holds%20the%20exact%20colours%2C%20sizes%2C%20spacing%20and%20glass%20values.%0A-%20A%20white%20version%20of%20the%20logo%20for%20dark%20pages.%0A%0AThe%20site%20itself%20does%20not%20change%20yet.%20The%20night%20on%20the%20page%20is%20a%20sample.%0AMerge%20the%20pull%20request%20of%20step%202.1%20%28feat%2Fcontent%29%20first.%0A%0ATested%3A%20screen%20sizes%20from%20320%20to%201920%20pixels%20wide%2C%20contrast%2C%20frontend%20tests%2C%20lint%20and%20build.)
- Next: step 2.3, foundations, in a new chat. Start from `feat/front-page-design` if its pull request is not merged. Take the names and values from `docs/design/front-page.css`. Form fields and cards are not designed yet: 2.3 adds them in the same style and writes them in `DESIGN.md`. The font Inter comes from Google today: host it with the site, so visitors are not sent to Google. The remarks for 2.3 at the end of `CONTENT.md` still count.

## 2026-12-30 21:17 | Part 2, step 2.3 foundations done
- Branch `feat/design-system`, started from `feat/front-page-design` because the pull requests of 2.1 and 2.2 were not merged yet. Merge them first.
- New: small style files in `frontend/src/styles`, the page `docs/design/components.html` that shows them, and the values of forms and cards in `DESIGN.md`.
- New: texts through `useLanguage()`, English by default, with an EN / FR switch in the top bar, on login and on register. Prices, dates and server messages can follow the language. How it works: `ARCHITECTURE.md`.
- Translated so far: login, register, the access page, the menu of the visitors. The other pages keep their English texts and their old look until they are rebuilt, so the switch changes little on them. The back office has no French texts yet: step 2.6 writes them.
- The font Inter (latin letters, open licence) is hosted with the site. No request to Google any more.
- `index.css` stays for the old pages, in a CSS layer. Decision: delete the rules of a page there when the page is rebuilt.
- Decision: in a list of nights only the first Reserve is white, because `DESIGN.md` allows one white button per page.
- Checked in a browser at 375 and 1440 px: the style page, login and register in French, home and party page, and two back office pages with an invented server. No sideways scrolling where measured. The top bar was too narrow for the French button on a phone: fixed. Screenshots: `D:\RAVE LIVE\mockups\shared-styles`, outside Git.
- Contrast, calculated over a white photo: at least 4.67 to 1 for every text.
- Not checked: Safari, Firefox, a real phone, and the settings for less transparency, less motion and high contrast.
- Tests: 89 frontend tests pass, 11 of them new. Lint has no error and the same 15 warnings, the build works. The backend did not change, so its tests were not run.
- Pull request: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...feat/design-system?quick_pull=1&title=Shared%20styles%2C%20English%20and%20French&body=Step%202.3.%20The%20base%20that%20every%20new%20page%20will%20use.%0A%0A-%20Small%20style%20files%20in%20frontend%2Fsrc%2Fstyles%3A%20colours%2C%20type%2C%20spacing%2C%20glass%2C%20buttons%2C%20forms%20and%20cards.%20Open%20docs%2Fdesign%2Fcomponents.html%20in%20a%20browser%20to%20see%20them.%0A-%20An%20EN%20%2F%20FR%20switch.%20English%20is%20the%20default%20and%20the%20choice%20is%20remembered.%20Prices%2C%20dates%20and%20server%20messages%20follow%20the%20language.%0A-%20The%20font%20Inter%20is%20hosted%20with%20the%20site%2C%20no%20longer%20loaded%20from%20Google.%0A%0AThe%20pages%20keep%20their%20old%20look%20until%20steps%202.4%20and%202.5.%20Only%20login%2C%20register%2C%20the%20access%20page%20and%20the%20menu%20of%20the%20visitors%20are%20translated%20so%20far.%0AMerge%20the%20pull%20requests%20of%20steps%202.1%20%28feat%2Fcontent%29%20and%202.2%20%28feat%2Ffront-page-design%29%20first.%0A%0ATested%3A%2089%20frontend%20tests%2C%20lint%2C%20build%2C%20and%20a%20browser%20at%20phone%20and%20desktop%20size.)
- Next: step 2.4, front page, in a new chat. Start from `feat/design-system` if its pull request is not merged. Take the page from `docs/design/front-page.html` and `front-page.css`: colours, glass, buttons and `.section` are already in `frontend/src/styles`, so only the header, the menu and the parts of the page are missing. The page and its header sit outside `AppLayout`, with `class="site"`. The date of the next night needs a format with the day of the week, in both languages: add it to `clubTime.js` and `useLanguage()`.

## 2026-12-30 21:29 | Part 2, step 2.4 front page done
- Branch `feat/front-page`, started from `feat/design-system` because the pull requests of 2.1, 2.2 and 2.3 were not merged yet. Merge them first, in order.
- New: `FrontPage.jsx`, `NextNight.jsx`, `SiteHeader.jsx` (with the phone menu), `SiteFooter.jsx`, `styles/header.css` and `styles/front-page.css`. How it fits: `ARCHITECTURE.md`.
- The next night comes from the API. A sold out night, or one without prices, has no Reserve.
- Photos: 9 MB to 0.9 MB, all WebP. The unused ones are deleted. JavaScript: one 580 kB file became a 310 kB main file (103 kB compressed) and one file per page.
- Removed: the old front page, `raveClub.js`, and about 2,100 lines of `index.css`. Also the phone, email, address and website at the bottom of the Artists page, because they are not confirmed.
- Changed: the message about an artist request exists in French too. A new page now opens at its top.
- Checked against `DESIGN.md` (approved in advance): at 1440x900 and 390x844, the measured blocks have the same place and size as the design page. Also looked at: French, signed in, no night, error, and 820 px. The night came from the local database, the other states from invented answers.
- Old pages compared with the previous version at both sizes: the 11 back office pages and the privacy policy are identical. The Nights, Artists, Reserve and account pages changed only as written above.
- Known, not new: on a phone, the old pages show a very large logo in their menu. It goes when 2.5 and 2.6 rebuild them.
- Not checked: Safari, Firefox, a real phone, and the settings for less transparency and less motion.
- Screenshots: `D:\RAVE LIVE\mockups\front-page-built`, outside Git.
- Tests: 101 frontend tests pass, 12 of them new. Lint has no error and the same 15 warnings, the build works. The backend did not change, so its tests were not run.
- Pull request: [create it, already filled in](https://github.com/aggniomar/raveos/compare/main...feat/front-page?quick_pull=1&title=New%20front%20page&body=Step%202.4.%20The%20site%20opens%20on%20the%20new%20front%20page%2C%20in%20English%20and%20French.%0A%0A-%20The%20next%20night%20comes%20from%20the%20application%2C%20with%20its%20empty%2C%20loading%20and%20error%20states.%0A-%20New%20header%20with%20a%20phone%20menu%2C%20and%20new%20footer%2C%20ready%20for%20the%20other%20pages.%0A-%20Photos%3A%20from%209%20MB%20to%200.9%20MB.%20Main%20JavaScript%20file%3A%20from%20580%20kB%20to%20310%20kB.%0A-%20The%20old%20front%20page%2C%20its%20styles%2C%20its%20unused%20photos%20and%20the%20unconfirmed%20contact%20details%20are%20removed.%0A%0AMerge%20the%20pull%20requests%20of%20steps%202.1%20%28feat%2Fcontent%29%2C%202.2%20%28feat%2Ffront-page-design%29%20and%202.3%20%28feat%2Fdesign-system%29%20first.%0A%0ATested%3A%20101%20frontend%20tests%2C%20lint%2C%20build%2C%20and%20a%20browser%20at%20phone%20and%20desktop%20size.)
- Next: step 2.5, public pages, in a new chat. Start from `feat/front-page` if its pull request is not merged. One pull request per page, in the order of `STEPS.md`. Use `SiteHeader` and `SiteFooter`, take the page out of `AppLayout`, and delete its old rules in `index.css`. `service-dj`, `radar-gig` and `service-masterclass` in `public/club` go with the old Nights and Artists pages.

## 2026-12-30 22:01 | Part 2, step 2.5 public pages done
- Six branches, each started from the one before, the first from `main`: `feat/nights-and-reserve`, `feat/reservation-saved`, `feat/artists-page`, `feat/login-register`, `feat/account-page`, `feat/privacy-policy`.
- Every public page has the approved look, in English and French, with its empty, loading and error states. How they fit together: `ARCHITECTURE.md`. What each looks like: end of `DESIGN.md`.
- Decision: `/reserve/:eventId` is the page of one night. It replaces the details window and the carousels, because `DESIGN.md` allows no sliding.
- Decision: the extras of the VIP ticket and similar promises are gone, because the club has not confirmed them (`CONTENT.md`).
- Decision: errors stay in the page. Messages in the corner only say that something worked.
- Changed: an artist application that cannot be loaded now says so and can be tried again. "Check again" also reads the application again, so a refusal appears at once.
- The privacy policy was written from the code: reservations without an account, WhatsApp, Cloudinary, time limits and deletion. Two points for Omar are in `CONTENT.md`: the contact, and the names of the hosts.
- Removed: the old visitor pages and components, three photos, and about 1,300 lines of `index.css`.
- Checked against `DESIGN.md` in Chrome at 390 and 1440 px, with invented answers in place of the server: every page, signed out, as a customer and as an artist, part of them in French. Screenshots: `D:\RAVE LIVE\mockups\public-pages-built`, outside Git.
- Not checked: a full reservation or request against the real server, Safari, Firefox, a real phone, and the settings for less transparency and less motion. Step 2.7 tests the full path.
- Tests: 124 frontend tests pass, 23 of them new. On each branch, tests and build pass and lint has no error. The backend did not change, so its tests were not run.
- Pull requests, in merge order:
  1. [New Nights and reservation pages](https://github.com/aggniomar/raveos/compare/main...feat/nights-and-reserve?quick_pull=1&title=New%20Nights%20and%20reservation%20pages&body=Step%202.5%2C%201%20of%206.%20The%20list%20of%20nights%20and%20the%20page%20of%20one%20night%2C%20in%20the%20new%20look%2C%20in%20English%20and%20French.%0A%0A-%20Photo%20cards%20with%20date%2C%20price%20and%20Reserve.%20Sold%20out%20and%20not%20on%20sale%20are%20said%20in%20words.%0A-%20One%20night%20has%20its%20own%20page%3A%20photos%2C%20details%20and%20rules%20beside%20the%20form%2C%20then%20a%20summary%20before%20anything%20is%20sent.%0A-%20The%20WhatsApp%20message%20stays%20in%20French.%0A-%20Old%20pages%2C%20carousels%20and%20their%20styles%20are%20removed.%0A%0AMerge%20this%20one%20first.)
  2. [Reservation saved as a ticket](https://github.com/aggniomar/raveos/compare/main...feat/reservation-saved?quick_pull=1&title=Reservation%20saved%20as%20a%20ticket&body=Step%202.5%2C%202%20of%206.%20After%20a%20reservation%2C%20a%20ticket%20shows%20the%20reference%20in%20very%20large%20letters%2C%20with%20the%20button%20that%20opens%20WhatsApp.%20English%20and%20French.%0A%0AMerge%20after%20%22New%20Nights%20and%20reservation%20pages%22.)
  3. [New Artists page and requests](https://github.com/aggniomar/raveos/compare/main...feat/artists-page?quick_pull=1&title=New%20Artists%20page%20and%20requests&body=Step%202.5%2C%203%20of%206.%20Portraits%20beside%20the%20request%20form%2C%20the%20visitor%27s%20own%20requests%2C%20and%20the%20profile%20form%20of%20an%20artist.%20English%20and%20French.%0A%0A-%20Messages%20and%20questions%20have%20the%20new%20look%20and%20can%20be%20closed%20with%20the%20keyboard.%0A-%20Three%20unused%20photos%20and%20the%20old%20styles%20are%20removed.%0A%0AMerge%20after%20%22Reservation%20saved%20as%20a%20ticket%22.)
  4. [New login and register pages](https://github.com/aggniomar/raveos/compare/main...feat/login-register?quick_pull=1&title=New%20login%20and%20register%20pages&body=Step%202.5%2C%204%20of%206.%20One%20photo%20and%20one%20glass%20panel.%20Problems%20are%20explained%20in%20the%20form.%20English%20and%20French.%0A%0AMerge%20after%20%22New%20Artists%20page%20and%20requests%22.)
  5. [New account page](https://github.com/aggniomar/raveos/compare/main...feat/account-page?quick_pull=1&title=New%20account%20page&body=Step%202.5%2C%205%20of%206.%20Profile%2C%20password%2C%20data%20download%2C%20artist%20application%20and%20account%20deletion%2C%20in%20English%20and%20French.%20The%20page%20for%20refused%20access%20has%20the%20new%20look%20too.%0A%0AMerge%20after%20%22New%20login%20and%20register%20pages%22.)
  6. [New privacy policy](https://github.com/aggniomar/raveos/compare/main...feat/privacy-policy?quick_pull=1&title=New%20privacy%20policy&body=Step%202.5%2C%206%20of%206.%20A%20policy%20written%20from%20what%20the%20application%20does%3A%20reservations%20without%20an%20account%2C%20WhatsApp%2C%20the%20image%20host%2C%20how%20long%20data%20is%20kept%2C%20and%20how%20to%20have%20it%20erased.%20English%20and%20French.%0A%0AThe%20project%20documents%20are%20updated%20for%20step%202.5.%0A%0APlease%20read%20it%20once%20before%20the%20site%20is%20public%3A%20it%20gives%20Instagram%20as%20the%20only%20contact.%0A%0AMerge%20last%2C%20after%20%22New%20account%20page%22.)
- Next: step 2.6, back office, in a new chat. Start from `feat/privacy-policy` if the pull requests are not merged. `AppLayout`, `Sidebar` and `Navbar` now serve only the team: their parts for visitors can go. Use `Field.jsx`, and write the French texts of the back office. When the last old page is rebuilt, `index.css` and its import go too.

## 2026-12-30 23:29 | Part 2, step 2.6 back office done
- Seven branches, each started from the one before, the first from `main`. Names and order: `STEPS.md`.
- Every page of the team has the approved look, in English and French, with empty, loading and error states. How it fits together: `ARCHITECTURE.md`. What each part looks like: end of `DESIGN.md`.
- Decision: people read "Nights" for events, as on the public site. Names in the code and addresses did not change.
- Decision: no chart library. Bars with the numbers written are enough, and lighter.
- Decision: errors stay in the page or window, with what was typed. The corner only says that something worked.
- Decision: an artist keeps the public site and has one more page, "My booking requests".
- Changed: Settings has the language and a link to the account. The lines about the technology behind the site are gone.
- Removed: the old layout, eleven old components, `index.css`, `chart.js` and `react-chartjs-2`. The layout of 70 views was recorded before and after `index.css` went: only small differences were left, and those were corrected or accepted.
- Checked against `DESIGN.md` in Chrome, with invented answers in place of the server: administrator, manager, staff and artist, both languages. Overflow, contrast and touch areas were measured from 360 to 1440 px, also in open windows. Screenshots: `D:\RAVE LIVE\mockups\back-office-built`, outside Git.
- Not checked: the pages against the real server, Safari, Firefox and a real phone. Step 2.7 tests the full path.
- Tests: 151 frontend tests pass, 27 of them new. On each branch, tests and build pass and lint has no error (14 warnings). The backend did not change, so its tests were not run.
- Pull requests, in merge order:
  1. [Reservations, door and tickets](https://github.com/aggniomar/raveos/compare/main...feat/reservations-and-door?quick_pull=1&title=Reservations%2C%20door%20and%20tickets&body=Step%202.6%2C%201%20of%207.%20The%20first%20back%20office%20pages%20in%20the%20new%20look%2C%20in%20English%20and%20French.%0A%0A-%20New%20menu%20with%20search%2C%20a%20phone%20menu%2C%20language%20and%20sign%20out.%0A-%20Reservations%3A%20confirm%2C%20cancel%2C%20and%20let%20people%20in%20at%20the%20door%20with%20large%20buttons.%0A-%20Tickets%3A%20add%2C%20change%2C%20search%20and%20delete.%0A-%20Messages%20of%20the%20server%20are%20translated%20too.%0A%0AMerge%20this%20one%20first.)
  2. [New dashboard](https://github.com/aggniomar/raveos/compare/main...feat/back-office-dashboard?quick_pull=1&title=New%20dashboard&body=Step%202.6%2C%202%20of%207.%20Figures%2C%20simple%20charts%20and%20recent%20activity%2C%20in%20the%20new%20look.%0A%0A-%20Every%20number%20of%20a%20chart%20is%20written.%0A-%20The%20chart%20library%20is%20removed%2C%20so%20the%20page%20loads%20less.%0A-%20Staff%20still%20do%20not%20see%20the%20revenue.%0A%0AMerge%20after%20%22Reservations%2C%20door%20and%20tickets%22.)
  3. [New events and calendar pages](https://github.com/aggniomar/raveos/compare/main...feat/events-and-calendar?quick_pull=1&title=New%20events%20and%20calendar%20pages&body=Step%202.6%2C%203%20of%207.%20Nights%20as%20rows%20with%20photo%2C%20date%20and%20seats%2C%20and%20a%20calendar%20by%20month.%0A%0A-%20The%20form%20keeps%20photos%2C%20prices%2C%20artist%20and%20equipment.%0A-%20Equipment%20shows%20what%20is%20free%20at%20that%20time.%0A-%20On%20a%20phone%2C%20the%20calendar%20is%20a%20list%20of%20nights.%0A%0AMerge%20after%20%22New%20dashboard%22.)
  4. [New artists and applications pages](https://github.com/aggniomar/raveos/compare/main...feat/artists-and-applications?quick_pull=1&title=New%20artists%20and%20applications%20pages&body=Step%202.6%2C%204%20of%207.%20The%20artists%20of%20the%20club%2C%20and%20the%20people%20who%20ask%20to%20join%20them.%0A%0A-%20Staff%20can%20read%20artists.%20Managers%20and%20administrators%20can%20change%20them.%0A-%20An%20application%20is%20accepted%20or%20declined%20with%20a%20message.%0A%0AMerge%20after%20%22New%20events%20and%20calendar%20pages%22.)
  5. [New artist bookings page](https://github.com/aggniomar/raveos/compare/main...feat/artist-bookings?quick_pull=1&title=New%20artist%20bookings%20page&body=Step%202.6%2C%205%20of%207.%20Requests%20from%20customers%20and%20bookings%20for%20the%20nights%20of%20the%20club.%0A%0A-%20Confirm%2C%20decline%2C%20or%20change%20a%20reply.%0A-%20An%20artist%20has%20a%20page%20with%20only%20their%20own%20requests%2C%20with%20a%20link%20in%20the%20header.%0A%0AMerge%20after%20%22New%20artists%20and%20applications%20pages%22.)
  6. [New equipment page](https://github.com/aggniomar/raveos/compare/main...feat/equipment?quick_pull=1&title=New%20equipment%20page&body=Step%202.6%2C%206%20of%207.%20What%20the%20club%20owns%2C%20what%20is%20free%20today%2C%20and%20for%20which%20night%20the%20rest%20is%20reserved.%0A%0A-%20More%20available%20than%20owned%20is%20refused%20in%20the%20form.%0A-%20Staff%20can%20read.%20Managers%20and%20administrators%20can%20change.%0A%0AMerge%20after%20%22New%20artist%20bookings%20page%22.)
  7. [Users, activity and settings](https://github.com/aggniomar/raveos/compare/main...feat/users-activity-settings?quick_pull=1&title=Users%2C%20activity%20and%20settings&body=Step%202.6%2C%207%20of%207.%20The%20last%20pages%20in%20the%20new%20look.%0A%0A-%20Users%3A%20requests%20to%20delete%20an%20account%20show%20their%20date%20limit.%0A-%20Settings%3A%20display%2C%20language%20and%20account.%0A-%20The%20old%20layout%2C%20its%20components%20and%20its%20stylesheet%20are%20removed.%0A-%20The%20project%20documents%20are%20updated%20for%20step%202.6.%0A%0AMerge%20last%2C%20after%20%22New%20equipment%20page%22.)
- Next: step 2.7, close Part 2, in a new chat. Start from `feat/users-activity-settings` if the pull requests are not merged. Run the site with the local database and follow the full path: reserve, confirm, let in, for each role.

## 2026-12-31 00:59 | Part 2, step 2.7 full path test done
- One branch, `fix/full-path-test`, from `main`. The seven branches of step 2.6 were already merged.
- Tested in Chrome against the real server and the local database, at phone and desktop size, in English and French:
  - Visitor: front page, nights, reserve (also a double click and a blocked WhatsApp window), saved reservation, sold out, not on sale, unknown night, with and without a WhatsApp number. No WhatsApp message was sent.
  - Team: confirm, cancel, let a group in twice, two doors at the same moment, an expired reservation confirmed late, then every page of the back office.
  - Artist path: application, its acceptance, profile, request from a customer, answers of the artist and of the team, answer shown to the customer.
  - Roles: 18 pages for visitor, customer, artist, staff, manager and administrator, and 13 server routes. Each opens only what it should.
- Compared with `DESIGN.md`: 216 views and open windows from 360 to 1440 px. No overflow, contrast at least 4.5 to 1 on plain backgrounds, touch areas of 44 px, no English text left in French. Less motion and less transparency work, and the keyboard focus is always visible.
- Fixed, with tests:
  - Searching a night by its place found nothing unless a status was chosen (`EventService`).
  - An artist without a published profile saw a server error on "My booking requests". The page now says to publish the profile.
  - "My artist profile" opened the top of the Artists page. It now goes to the form.
  - "Less movement" was lost on the public pages after a reload.
  - The activity list showed "System, SYSTEM" for a sign-up. It now says "The site".
  - The dashboard said "No revenue yet" beside a revenue, when the bookings were in later months.
  - A warning of React about the first photo of the front page.
- Left as it is, for Omar to know:
  - The same artist can be booked twice on the same night. Only two different nights at the same time are refused.
  - An artist who deletes their profile and publishes a new one no longer sees the old requests. The team still sees them.
  - Without a WhatsApp number, the last button still says "Confirm on WhatsApp". The number comes at step 3.7.
- Not tested: Safari, Firefox, a real phone, and pictures on Cloudinary (the local site keeps them on disk).
- Tests: 289 backend and 154 frontend tests pass, 4 of them new. Lint has no error (14 warnings). The build passes.
- The local database was put back as it was before the test. Screenshots: `D:\RAVE LIVE\mockups\full-path-test`, outside Git.
- Pull request, the only one to merge: [Full path test, with seven small fixes](https://github.com/aggniomar/raveos/compare/main...fix/full-path-test?quick_pull=1&title=Full%20path%20test%2C%20with%20seven%20small%20fixes&body=Step%202.7%3A%20the%20whole%20site%20was%20tested%20in%20Chrome%20with%20the%20real%20server%20and%20the%20local%20database%2C%20for%20every%20role%2C%20on%20phone%20and%20desktop%2C%20in%20English%20and%20French.%0A%0AFixed%3A%0A-%20Searching%20a%20night%20by%20its%20place%20now%20finds%20it.%0A-%20An%20artist%20without%20a%20published%20profile%20is%20told%20to%20publish%20one%2C%20instead%20of%20an%20error.%0A-%20%22My%20artist%20profile%22%20opens%20at%20the%20profile%20form.%0A-%20%22Less%20movement%22%20also%20counts%20on%20the%20public%20pages%20after%20a%20reload.%0A-%20The%20activity%20list%20says%20%22The%20site%22%20for%20a%20sign-up%2C%20not%20%22SYSTEM%22.%0A-%20The%20dashboard%20no%20longer%20says%20%22no%20revenue%20yet%22%20when%20there%20is%20some%20in%20later%20months.%0A-%20A%20technical%20warning%20on%20the%20front%20page%20is%20gone.%0A%0ATests%3A%20289%20backend%20and%20154%20frontend%20tests%20pass.)
- Next: Part 3, step 3.1. It waits for Omar.

## 2026-12-31 01:04 | Part 2 closed
- Omar merged `fix/full-path-test` (pull request 31). Checked: `main` is at `b1ee242` and holds every branch of Part 2.
- Nothing is left running: the backend, the frontend and the local database container are stopped.
- This entry is on the branch `docs/part-2-closed`. It can be merged with the first pull request of Part 3: start that branch from this one.
- Next: Part 3, step 3.1. It waits for Omar.

## 2026-12-31 12:18 | New look, first examples
- Omar wants to change the look: smaller sizes, clearer and lighter glass, grey particles falling like snow on black, more contrast, parts that fade in on scroll.
- Five mockups for this are in `D:\RAVE LIVE\mockups\new-style`, outside Git: two front pages (A and B), front page on a phone, nights, reservation.
- The site and `DESIGN.md` are not changed. Next: Omar chooses a direction.

## 2026-12-31 12:36 | New look, second example
- Omar prefers front page B, without a border around the top bar and with less shiny glass.
- Corrected mockup: `D:\RAVE LIVE\mockups\new-style\B2-home-soft-panel.png`. It waits for his confirmation. The site is not changed.

## 2026-12-31 12:42 | New look, confirmed and planned
- Omar confirmed the mockup `B2-home-soft-panel.png` for the whole site, one page per chat.
- Rules: `DESIGN.md`, "The new look". Order: `STEPS.md`, steps 2.8 to 2.29, before Part 3.
- Branch for the public pages: `feat/new-look`, started from `main`. The code of the site is not changed yet.
- Next: step 2.8, shared look and front page. It stops for Omar's approval.

## 2026-12-31 12:52 | Step 2.8, shared new look and front page
- The new look is in the real site, on `feat/new-look`: smaller sizes, flat grey panels without border, header without a box, grey particles that fall behind every page, parts that fade in once.
- The front page is rebuilt like the mockup `B2-home-soft-panel.png`, with the club's own crowd photo. Every text, link and state is kept. "See all nights" is now a word beside Reserve instead of a second button.
- New components: `Snow.jsx` and `FadeIn.jsx`. Exact values: `DESIGN.md`, "The new look, exact values".
- Checked in Chrome from 360 to 1920 px, in English and French: a night, sold out, empty, loading, error, long names, phone menu, keyboard, less motion. Lowest text contrast: 7.63 to 1. The 20 other pages open with the new values: nothing wider than the screen, lowest contrast 5.35 to 1.
- The other pages are not restyled yet: some titles in the back office are still large.
- Not tested: Safari, Firefox, a real phone.
- Tests: 159 frontend tests pass, 5 of them new. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git. The night on them is a sample.
- Next: **STOP**. Omar looks at the screenshots. After his yes: step 2.9, Nights.

## 2026-12-31 13:07 | Step 2.8 approved
- Omar approved the front page: it is the model for every other page.
- Steps 2.9 to 2.29 go on without waiting, one page per chat.
- Next: step 2.9, Nights (`/join-party`), on `feat/new-look`.

## 2026-12-31 13:12 | Step 2.9, Nights in the new look
- `/join-party` has the new look: flat grey cards, photos that disappear into the panel, parts that fade in once. One night alone gets one wide panel. Every text, link and state is kept, and only the first Reserve is white.
- Empty, loading and error are now panels, like on the front page. Values: `DESIGN.md`, "Nights".
- Files: `Nights.jsx` and `nights.css`. The page of one night uses other rules of `nights.css`, which did not change.
- Checked in Chrome from 360 to 1920 px, in English and French: one, two and five nights, sold out, not on sale, long names, no photo, empty, loading, error, less motion, keyboard. Lowest text contrast: 9.81 to 1. Nothing is wider than the screen. `/reserve/:id` still opens correctly.
- To look at in step 2.10: on a phone in French, the link to the privacy policy in the form is 42 px high, on two lines.
- Not tested: Safari, Firefox, a real phone.
- Tests: 159 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git. The nights on them are samples.
- Next: step 2.10, Reserve a night (`/reserve/:eventId`), on `feat/new-look`.

## 2026-12-31 13:18 | Step 2.10, Reserve a night in the new look
- `/reserve/:eventId` has the new look: from 960 px the night is on the left and the form on the right. On a phone the form comes first. Every text, link, check and state is kept. Prices, seats and the sending of the form are not changed.
- Loading, not found, error, sold out, not on sale and over are now panels. A cancelled night is "not found", as before. Values: `DESIGN.md`, "Reserve a night".
- Corrected: on a phone in French, the link to the privacy policy was 42 px high on two lines. It is now on one line, 45 px high. The rule is in `forms.css`, so the artist forms have it too.
- Files: `Reserve.jsx`, `nights.css`, `forms.css`.
- Checked in Chrome from 360 to 1920 px, in English and French: every state above, form errors, summary, going back to change, sending, sending refused, a double click (one request), long names, no photo, two and four photos, less motion, keyboard. Lowest text contrast: 9.81 to 1. Nothing is wider than the screen.
- The sending was checked with sample answers: no reservation was saved. Not tested: a real reservation in the browser, Safari, Firefox, a real phone.
- Tests: 159 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git. The nights on them are samples.
- Next: step 2.11, Reservation saved (`/reservation`), on `feat/new-look`.

## 2026-12-31 13:22 | Step 2.11, Reservation saved in the new look
- `/reservation` has the new look: one flat grey ticket in two halves, the reference and the details, side by side from 960 px. The two round holes are really cut out: before, they were painted black over the particles. Every text, link and state is kept.
- The reference is smaller (56 px at most, before 136 px) but is still the largest text. Without a reservation, the page shows a panel like on Nights. Values: `DESIGN.md`, "Reservation saved".
- Files: `ReservationSaved.jsx` and `ticket.css`. The saved request on `/book-artist` uses the same reference: checked too.
- Checked in Chrome from 320 to 1920 px, in English and French: with and without a WhatsApp link, WhatsApp blocked, with and without an end time, no reservation, long names, a long reference, the widest possible reference, less motion, keyboard. Lowest text contrast: 9.81 to 1. Nothing is wider than the screen.
- One real reservation was made in the browser on the local database, from `/reserve/:eventId` to `/reservation`: 2 tickets, right total, seats taken, reference shown. This also closes the open point of step 2.10. The test records were removed, and the database is the same as before.
- Not tested: a real WhatsApp message (the club has no number yet), Safari, Firefox, a real phone.
- Tests: 159 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git. The reservations on them are samples.
- Next: step 2.12, Book an artist (`/book-artist`), on `feat/new-look`.

## 2026-12-31 13:37 | Step 2.12, Book an artist in the new look
- `/book-artist` has the new look: the cover photo comes out of the black and goes back into it, the artists have flat grey cards like the nights, and the request opens in a panel beside them. "Your requests" is now one panel for each request. Every text, link, check and state is kept.
- The artist profile and the artist application have the new look too. The application is on `/privacy-account`: only its form changed, the page itself is step 2.15.
- Corrected: an artist who opened a request saw two white buttons, now one. On a very small phone the title was on a bright part of the photo (3.21 to 1), now it is on black. Values: `DESIGN.md`, "Book an artist".
- Files: `BookArtist.jsx`, `ArtistProfileForm.jsx`, `ArtistApplication.jsx`, `artists.css`, and the rule for one night alone in `nights.css`, checked again on the Nights page.
- Checked in Chrome from 320 to 1920 px, in English and French: visitor, customer, artist with and without a profile, loading, error, empty, one, three and eight artists, no photo, long names, panel open and closed, form errors, sending, refused, saved with and without WhatsApp, requests in every status, the application in every state, less motion, keyboard. Lowest text contrast: 9.66 to 1. Nothing is wider than the screen.
- One real test on the local database, in the browser: an application was sent and approved, the artist published a profile, and a customer requested that artist. The test records were removed, and the database is the same as before.
- Not tested: a photo really uploaded in the new look, a real WhatsApp message (the club has no number yet), Safari, Firefox, a real phone.
- Tests: 159 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git. The artists on them are samples.
- Next: step 2.13, Login (`/login`), on `feat/new-look`.

## 2026-12-31 13:42 | Step 2.13, Login in the new look
- `/login` has the new look: the photo comes out of the black and goes back into it, the particles show, and the panel is smaller, with a small title and a small white button. Every text, link, check, message and redirection is kept: the sign-in code is not changed. Values: `DESIGN.md`, "Login".
- Files: `Login.jsx` and `auth.css`. The new rules only apply with the class `auth-soft`, so `/register` looks the same as before: checked on phone and desktop.
- Checked in Chrome from 320 to 1920 px, in English and French: empty, field errors, wrong password, server error, too many attempts, sending, a very long email, less motion, keyboard. Lowest text contrast: 5.43 to 1. Nothing is wider than the screen.
- Redirections, with sample answers: each of the five roles lands on its page, a visitor goes back to the page they came from, a page that is not allowed leads to the front page, and someone already signed in does not see the form.
- One real sign-in on the local database, in the browser: a wrong password was refused, then the right one opened the account page the visitor had asked for. The test records were removed, and the database is the same as before.
- Not tested: too many real attempts (sample answer only), Safari, Firefox, a real phone.
- Tests: 159 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git.
- Next: step 2.14, Register (`/register`), on `feat/new-look`.

## 2026-12-31 13:47 | Step 2.14, Register in the new look
- `/register` has the same look as `/login`: the photo comes out of the black and goes back into it, the panel is 440 px wide (before 520 px), the title is small and the white button is a small pill. Every text, link, check, tick box and message is kept: the sign-up code is not changed.
- The class `auth-soft` is gone: its values are now the normal ones of `auth.css`. `/login` has exactly the same positions, sizes and fonts as before, measured on six screen sizes in both languages. Values: `DESIGN.md`, "Login and Register".
- Files: `Register.jsx`, `Login.jsx` (one class name) and `auth.css`.
- Checked in Chrome from 320 to 1920 px, in English and French: empty, field errors, privacy policy not ticked, email already used, server error, too many attempts, sending, account created, a very long name and email, less motion, keyboard. Someone already signed in does not see the form: each of the five roles lands on its page. Lowest text contrast: 5.04 to 1. Nothing is wider than the screen.
- One real sign-up on the local database, in the browser: the account was created with the customer role, the privacy date saved and no marketing consent, then it signed in. The same email a second time was refused. The test records were removed, and the database is the same as before.
- Not tested: too many real attempts (sample answer only), Safari, Firefox, a real phone.
- Tests: 159 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git.
- Next: step 2.15, Account (`/privacy-account`, and `/unauthorized`), on `feat/new-look`.

## 2026-12-31 13:54 | Step 2.15, Account in the new look
- `/privacy-account` and `/unauthorized` have the new look: small panel titles, smaller buttons, and each panel fades in. Every text, link, check and message is kept: the code that saves, changes the password, exports and asks for deletion is not changed.
- Corrected: with the artist application open, the page had two white buttons. "Save" is now outlined until the form is sent or closed. A test checks it.
- Corrected: a very long artist name pushed the panels past the edge of a phone, and made the columns unequal on a desktop. It now goes to the next line. Values: `DESIGN.md`, "Account".
- Files: `PrivacyAccount.jsx`, `Unauthorized.jsx`, `ChangePasswordForm.jsx`, `ArtistApplication.jsx`, `account.css`, `account.test.jsx`.
- Checked in Chrome from 320 to 1920 px, in English and French, with sample answers: customer, artist, administrator; profile, password, export and deletion with their errors, waiting and success; the confirmation window; the application in every state; very long texts, less motion, keyboard. A visitor goes to `/login`. Lowest text contrast: 9.81 to 1. Nothing goes past the edge of the screen.
- One real test on the local database, in the browser, with an invented account: name and news choice saved, wrong password refused, password changed (the old one no longer signs in), data exported without any password in it, deletion asked then cancelled. The test records were removed, and the database is the same as before.
- Not tested: an administrator really deleting an account, an artist application really sent (tested in step 2.12), Safari, Firefox, a real phone.
- Tests: 159 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git.
- Next: step 2.16, Privacy policy (`/privacy`), on `feat/new-look`, then the first pull request.

## 2026-12-31 14:02 | Step 2.16, Privacy policy in the new look, end of the public pages
- `/privacy` has the new look: small titles, less space between the parts, and the panel lines up with the header and the footer. No word, date or link is changed. Values: `DESIGN.md`, "Privacy policy".
- Corrected: an address that names one part, like `/privacy#rights`, stayed at the top of the page. It now opens at that part. A new test checks it. From the list, a part now stops closer to the header.
- All the public pages were compared together, on phone and desktop, in English and French: titles, places, panels, space and buttons are the same, and no page has more than one white button.
- Corrected in that comparison: on the front page, "Voir toutes les soirées" was cut on a 320 px phone, and a very long name of a night went past the panel. On Reserve, a very long place went past the edge of a 320 px phone. On other screens and with normal names, the front page has the same sizes as before.
- Files: `PrivacyPolicy.jsx`, `policy.css`, `front-page.css`, `pages.css`, `AppRoutes.test.jsx`.
- Checked in Chrome from 320 to 1920 px, in English and French: every link of the list, addresses with a part, very long names, less motion, keyboard. Lowest text contrast on `/privacy`: 9.81 to 1. Nothing goes past the edge of the screen. The database is the same as before.
- Not tested: Safari, Firefox, a real phone.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git.
- Pull request, the first of two: [New look for the public pages](https://github.com/aggniomar/raveos/compare/main...feat/new-look?quick_pull=1&title=New%20look%20for%20the%20public%20pages&body=Steps%202.8%20to%202.16.%20Every%20public%20page%20has%20the%20new%20look%3A%20black%20with%20fine%20grey%20particles%20that%20fall%20like%20snow%2C%20flat%20grey%20panels%2C%20small%20titles%2C%20small%20buttons%2C%20and%20parts%20that%20fade%20in%20once.%20Only%20the%20look%20changes%3A%20every%20text%2C%20rule%20and%20function%20stays.%20The%20back%20office%20pages%20come%20in%20a%20second%20pull%20request.%20They%20already%20use%20the%20new%20shared%20colours%2C%20sizes%20and%20panels.%0A%0A%2A%2APage%20by%20page%2A%2A%0A-%20Front%20page%3A%20small%20name%20and%20slogan%2C%20the%20next%20night%20in%20one%20flat%20panel%2C%20the%20crowd%20photo%20rising%20from%20the%20bottom.%0A-%20Nights%3A%20smaller%20cards%2C%20and%20one%20wide%20panel%20when%20there%20is%20only%20one%20night.%0A-%20Reserve%20a%20night%3A%20the%20night%20and%20the%20form%20in%20two%20equal%20panels.%0A-%20Reservation%20saved%3A%20one%20ticket%20in%20two%20halves%2C%20with%20a%20smaller%20reference.%0A-%20Book%20an%20artist%3A%20cards%20like%20the%20nights%2C%20the%20request%20beside%20them%2C%20one%20panel%20for%20each%20past%20request.%0A-%20Login%20and%20Register%3A%20a%20full%20photo%20with%20one%20small%20panel.%0A-%20Account%3A%20small%20panels%20in%20two%20columns.%0A-%20Privacy%20policy%3A%20one%20panel%2C%20with%20the%20list%20of%20its%20parts%20beside%20it.%20No%20word%20is%20changed.%0A%0A%2A%2ACorrected%20on%20the%20way%2A%2A%0A-%20Book%20an%20artist%3A%20an%20artist%20who%20opened%20a%20request%20saw%20two%20white%20buttons.%20Now%20there%20is%20one.%0A-%20Account%3A%20the%20same%20with%20the%20artist%20application%20open.%0A-%20Account%3A%20a%20very%20long%20artist%20name%20pushed%20the%20panels%20past%20the%20edge%20of%20a%20phone.%0A-%20Front%20page%3A%20on%20the%20smallest%20phones%2C%20%22See%20all%20nights%22%20was%20cut%20in%20French.%20A%20very%20long%20name%20of%20a%20night%20went%20past%20the%20panel.%0A-%20Reserve%20a%20night%3A%20a%20very%20long%20place%20went%20past%20the%20edge%20of%20a%20phone.%0A-%20Privacy%20policy%3A%20an%20address%20that%20names%20one%20part%2C%20like%20%2Fprivacy%23rights%2C%20now%20opens%20at%20that%20part.%0A%0A%2A%2AChecked%2A%2A%0A-%20Chrome%20from%20320%20to%201920%20px%2C%20in%20English%20and%20French%3A%20normal%2C%20empty%2C%20loading%20and%20error%20states%2C%20very%20long%20texts%2C%20keyboard%2C%20reduced%20motion.%0A-%20Text%20contrast%20is%20at%20least%204.5%20to%201%20on%20every%20page.%0A-%20Real%20reservation%2C%20artist%20request%2C%20sign-up%2C%20sign-in%20and%20account%20changes%20on%20the%20local%20database.%20The%20test%20records%20were%20removed.%0A-%20160%20frontend%20tests%2C%20lint%20and%20build%20pass.%20The%20backend%20is%20not%20changed.%0A%0A%2A%2ANot%20tested%2A%2A%0A-%20Safari%2C%20Firefox%20and%20a%20real%20phone.%0A-%20A%20real%20WhatsApp%20message%3A%20the%20club%20has%20no%20number%20yet.%0A-%20A%20photo%20really%20uploaded%20in%20the%20new%20look.)
- Its title: "New look for the public pages". Its text:

  > Steps 2.8 to 2.16. Every public page has the new look: black with fine grey particles that fall like snow, flat grey panels, small titles, small buttons, and parts that fade in once. Only the look changes: every text, rule and function stays. The back office pages come in a second pull request. They already use the new shared colours, sizes and panels.
  >
  > **Page by page**
  > - Front page: small name and slogan, the next night in one flat panel, the crowd photo rising from the bottom.
  > - Nights: smaller cards, and one wide panel when there is only one night.
  > - Reserve a night: the night and the form in two equal panels.
  > - Reservation saved: one ticket in two halves, with a smaller reference.
  > - Book an artist: cards like the nights, the request beside them, one panel for each past request.
  > - Login and Register: a full photo with one small panel.
  > - Account: small panels in two columns.
  > - Privacy policy: one panel, with the list of its parts beside it. No word is changed.
  >
  > **Corrected on the way**
  > - Book an artist: an artist who opened a request saw two white buttons. Now there is one.
  > - Account: the same with the artist application open.
  > - Account: a very long artist name pushed the panels past the edge of a phone.
  > - Front page: on the smallest phones, "See all nights" was cut in French. A very long name of a night went past the panel.
  > - Reserve a night: a very long place went past the edge of a phone.
  > - Privacy policy: an address that names one part, like /privacy#rights, now opens at that part.
  >
  > **Checked**
  > - Chrome from 320 to 1920 px, in English and French: normal, empty, loading and error states, very long texts, keyboard, reduced motion.
  > - Text contrast is at least 4.5 to 1 on every page.
  > - Real reservation, artist request, sign-up, sign-in and account changes on the local database. The test records were removed.
  > - 160 frontend tests, lint and build pass. The backend is not changed.
  >
  > **Not tested**
  > - Safari, Firefox and a real phone.
  > - A real WhatsApp message: the club has no number yet.
  > - A photo really uploaded in the new look.

- Next: step 2.17, back office menu and dashboard (`/dashboard`), on the new branch `feat/new-look-office`, started from the end of `feat/new-look`.

## 2026-12-31 14:12 | Step 2.17, back office menu and dashboard in the new look
- Branch `feat/new-look-office`, started from the end of `feat/new-look`. The first pull request still waits for Omar.
- Shared parts: menu, search, page title, figures, table, status, window, and the loading, error and empty states. Smaller sizes, flat panels. A table now lies on one panel. Exact values in `DESIGN.md`.
- Dashboard: smaller numbers and charts, thinner lines. Nothing fades in.
- Only `styles/office.css` changed. No component, text, role rule, link or CSV export was touched.
- Corrected on the way: a very long name of a night or an artist pushed the short lists and the search results past their panel, and made a phone zoom out. On a touch screen from 1100 px, the lines of the menu now have their 44 px: the old rule was never used.
- Checked in Chrome from 320 to 1920 px, in English and French, with sample answers: administrator, manager, staff and artist; normal, empty, loading and error; very long names and very large numbers; search closed, open, loading, error, empty and with results; phone menu with Escape; keyboard; less motion. Staff see no revenue, no users, no activity page and two quick actions, as before.
- Every other back office page opened on phone and desktop, with its first window, and at 860, 1100 and 1280 px in French: nothing past the edge with normal names. Lowest text contrast: 5.39 to 1. The database is the same as before.
- Seen, not changed:
  - Artist bookings: a name of more than 100 letters without a space makes the table wider than the screen. It was so before: step 2.25.
  - Search with Ctrl K: the focus lands on "Close" and not in the field, so the first letters typed are lost. It was so before, and it is a function, not the look.
  - Dashboard at 320 px: amounts above one billion DH touch the title of the chart.
- Not tested: Safari, Firefox, a real phone.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git.
- Next: step 2.18, reservations and door (`/reservations`), on the same branch `feat/new-look-office`.

## 2026-12-31 15:20 | Step 2.18, reservations and door in the new look
- Branch `feat/new-look-office`. The first pull request still waits for Omar.
- `/reservations` and the window "Admit": smaller reference and calmer cards, but Admit, the list of people and the number of people stay large for a phone in the dark. Exact values in `DESIGN.md`.
- Changed: `styles/office.css`, and four class names in `Reservations.jsx`. No function, text, role rule or link was touched.
- Decided: Admit stays white on every reservation that can enter. Confirm is outlined.
- Corrected on the way: a very long name of a night went past the edge of the window "Admit". On a finished reservation, an empty line under the text is gone.
- Checked in Chrome from 320 to 1920 px, in English and French, with sample answers: administrator, manager and staff; every status; nobody, a part and everyone inside; one and many people; loading, error, nothing waiting, nothing found, several pages; a refusal, a busy button, the question before cancelling; very long names and large amounts; keyboard; less motion. Nothing past the edge, touch areas of 44 px at least. Lowest text contrast: 7 to 1.
- Real run on the local database: two reservations made, one confirmed and admitted in two parts (1, then 2), one cancelled. The seat count of the night was right. The test records were removed and the database is the same as before.
- Not tested: Safari, Firefox, a real phone, a touch tablet wider than 860 px.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git.
- Next: step 2.19, tickets (`/tickets`), on the same branch `feat/new-look-office`.

## 2026-12-31 16:57 | Step 2.19, tickets in the new look
- Branch `feat/new-look-office`. The first pull request still waits for Omar.
- `/tickets` already had most of the new look from the shared parts of step 2.17. Corrected: the search with two lists between 640 and 1199 px, where the button was alone on a line, and very long names, which made the table and the question before cancelling wider than their place.
- Changed: `styles/office.css`, `styles/messages.css`, and one class name in `Tickets.jsx`. No function, text, role rule or link was touched. Artist bookings also has two lists and gets the same search.
- Checked in Chrome from 320 to 1920 px, in English and French, with sample answers: administrator, manager and staff; every status; ticket of a reservation and of the team; a night that is not found; no figures, loading, error, no ticket, nothing found, several pages; the windows new, edit and view; form with errors, refused and busy; the question before cancelling and a cancel that fails; very long names and large amounts; keyboard; less motion. Nothing past the edge, touch areas of 44 px at least. Lowest text contrast: 5.39 to 1.
- Real run on the local database: one ticket made, edited, viewed and cancelled. The test records were removed and the database is the same as before.
- Not tested: Safari, Firefox, a real phone.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git.
- Next: step 2.20, events (`/events`), on the same branch.

## 2026-12-31 17:02 | Step 2.20, events in the new look
- Branch `feat/new-look-office`. The first pull request still waits for Omar.
- `/events`, with the windows view, new and edit: calmer and lower rows, and a shorter form on a phone. Exact values in `DESIGN.md`.
- Changed: `styles/office.css`, and one class name in `EventForm.jsx`. No function, text, role rule or link was touched.
- Corrected on the way: a very long place or equipment name went past the edge of its panel.
- Smaller boxes for long texts and the place of "Remove the photo" are shared: the forms of artists, equipment and artist bookings have them too. These pages, users and calendar were opened on phone and desktop: nothing past the edge.
- Checked in Chrome from 320 to 1920 px, in English and French, with sample answers: administrator, manager and staff (staff only see "View", as before); every status; empty and full nights; loading, error, no night, nothing found; form with errors, refused and busy; equipment loading, failed, none, in repair and not free; the questions before cancelling and deleting; very long names and large numbers; keyboard; less motion. Touch areas of 44 px at least. Lowest text contrast: 7 to 1.
- Real run on the local database: one night made, edited, viewed, cancelled and deleted. The test records were removed and the database is the same as before.
- Not tested: Safari, Firefox, a real phone, sending a real photo.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Screenshots: `D:\RAVE LIVE\mockups\new-look-built`, outside Git.
- Next: step 2.21, calendar (`/calendar`), on the same branch.

## 2026-12-31 17:15 | Steps 2.21 to 2.28, the last back office pages in the new look
- Branch `feat/new-look-office`. The first pull request still waits for Omar.
- Omar asked for all the remaining pages in one go, and will do the checks in the browser later.
- Calendar, equipment, artists, applications, artist bookings, users, activity and settings. Exact values in `DESIGN.md`. Most of these pages already had the shared parts of 2.17 to 2.20.
- Changed: `styles/office.css`, and class names in `Settings.jsx`, `Bookings.jsx`, `ArtistRequests.jsx` and `Activity.jsx`. No function, text, role rule or link was touched. Three card styles that no page uses were removed from `cards.css`.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes. The backend is not changed.
- Not tested: these eight pages were not opened in a browser. No screenshots, contrast, keyboard, phone or French check, and no real run.
- Next: step 2.29. Look at every page, then the second pull request.

## 2026-12-31 18:43 | Step 2.29, the new look is closed
- Omar merged both pull requests into `main`: number 33 (public pages), then number 34 (back office). Checked: `main` has every commit and the same files as `feat/new-look-office`.
- Omar closed Part 2. The pages of 2.21 to 2.28 have no recorded browser check here (contrast, keyboard, phone, French): anything found later is a small fix.
- This entry is on `feat/new-look-office`, after the merge. Start the next branch from it, so it goes along with the next pull request.
- Next: Part 3, step 3.1 (host and cost). It waits for Omar.

## 2027-01-01 01:20 | Clear glass panels, step 1 of 5: the main style
- Branch `feat/clear-glass`, started from `feat/new-look-office`. Omar sent a picture of the panels to follow: clear dark glass, a soft blur, a thin light edge, instead of the grey ones.
- Changed: the panel values in `tokens.css`, and the edge in `glass.css` and `office.css` (lists, messages of a page, calendar). No size, text, button or function was touched.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes.
- Opened on a computer screen in English: home, sign in, dashboard, nights. Screenshots: `D:\RAVE LIVE\mockups\clear-glass`, outside Git.
- Not done yet: contrast is not measured, phone and French are not checked. The values in `DESIGN.md` are still the old ones (step 5).
- With this blur, the small particles do not show through a panel.
- STOP: Omar looks at the screenshots. Next: step 2, the panels over photos. Then 3, windows, messages and menus. 4, every page. 5, notes and pull request.

## 2027-01-01 01:31 | Clear glass panels, step 2 of 5: the panels over photos
- Omar saw step 1 and asked for step 2.
- Before: text went down to 2.08 to 1 on register, 2.49 on sign in and 3.04 on the first screen of the front page with a long night.
- Changed: one rule in `glass.css`. Inside `.hero` and `.auth`, what is behind the glass is darker: `blur(16px) brightness(0.36)`. The artist panel of the front page was already fine (7.5 to 1) and stays as it was.
- Measured on the brightest point inside each panel, in English, at 320, 390, 768, 1024, 1440 and 1920 px: lowest contrast 5.43 to 1 (register). The long night is a panel made larger for the test, not a real night.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes.
- Not checked: French, forms with errors, other browsers (step 4).
- Screenshots: `D:\RAVE LIVE\mockups\clear-glass`, names that start with `step2`, outside Git.
- STOP: Omar asked to stop here. Next: step 3, windows, messages, phone menu and dropdowns.

## 2027-01-01 01:37 | Clear glass panels, step 3 of 5: windows, messages, menus and dropdowns
- Omar asked for step 3. The phone menus already had the new glass since step 1.
- Changed: windows and questions, short messages, the answer to an artist request, and the open list of a dropdown. Files: `tokens.css`, `glass.css`, `office.css`, `messages.css`, `header.css`, `forms.css`.
- New value `--glass-filter-dark`: `blur(16px) brightness(0.3)`, for parts that can stand over anything.
- Dropdowns: glass only with a mouse and in a browser that has `appearance: base-select`. Elsewhere the browser draws its own list, now black. A phone keeps its own list.
- The plain grey for browsers without blur, or for visitors who ask for less transparency, now covers every panel. Not opened in such a browser.
- Measured over a pure white page, at 1440 and 390 px, in English: lowest contrast 5.19 to 1 (search window). The two messages were sample ones put in the page.
- Dropdown tried on `/events` with the mouse and the keyboard (space, arrows, enter, escape): it works. The question before deleting was opened, and nothing was deleted.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes.
- Not checked: French, Safari, Firefox, a real phone, the dropdown of the equipment picker.
- Screenshots: `D:\RAVE LIVE\mockups\clear-glass`, names that start with `step3`, outside Git.
- STOP: Omar asked to stop here. Next: step 4, every page, computer and phone, English and French.

## 2027-01-01 01:49 | Clear glass panels, step 4 of 5: every page
- Omar asked for step 4. Checked in Chrome: 34 states of the 22 pages, at 1440 and 390 px, in English and French. Sample answers, so the database was not used. Included: empty forms sent with their errors, and the forms of nights, tickets, equipment, artists, artist bookings and users.
- Looked for: text contrast, a page wider than the screen, text past its panel, grey left over, missing texts, errors in the browser.
- Lowest text contrast: 6.53 to 1 (sign in, phone, French). Nothing wider than the screen, no grey left, no missing text, no error.
- Found and corrected, in `forms.css`, `ticket.css` and `header.css`:
  - a dropdown text on two lines in French, since step 3. It stays on one line now;
  - a second line along the tear of the saved ticket, since step 1;
  - the links at the top on two lines for an artist in French, from 960 px. This one is older.
- The pages these changes touch were checked again, also at 1000 px.
- Seen and left: with very long names, a price in the list of tickets goes on two lines ("150" and "DH"). Between 800 and 959 px, the links of an artist in French can still take two lines.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes.
- Not checked: Safari, Firefox, a real phone, the pages as manager or staff, loading and failure messages, the dropdown of the equipment picker.
- Screenshots: `D:\RAVE LIVE\mockups\clear-glass\all-pages`, outside Git.
- STOP: Omar asked to stop here. Next: step 5, `DESIGN.md` and the pull request.

## 2027-01-01 01:55 | Clear glass panels, step 5 of 5: notes and pull request
- `DESIGN.md` has a new first part, "Clear glass", with the exact values. The old values of the grey panels were removed.
- Tests: 160 frontend tests pass. Lint has no error (14 warnings, as before). The build passes.
- Pull request: `feat/clear-glass` into `main`, one only. It joins without a conflict. It also carries the closing notes of step 2.29. Title: "Clear glass panels on the whole site". Link with the title and text filled in:
  https://github.com/aggniomar/raveos/compare/main...feat/clear-glass?quick_pull=1&title=Clear%20glass%20panels%20on%20the%20whole%20site&body=The%20grey%20panels%20become%20clear%20dark%20glass%20with%20a%20soft%20blur%20and%20a%20thin%20light%20edge%2C%20on%20every%20page.%0A%0A-%20Menu%2C%20cards%2C%20lists%2C%20forms%2C%20calendar%2C%20windows%2C%20messages%20and%20dropdowns%20have%20the%20same%20glass.%0A-%20Over%20the%20photos%20of%20the%20home%2C%20sign%20in%20and%20register%20pages%2C%20the%20glass%20is%20darker%20so%20the%20text%20stays%20readable.%0A-%20Without%20blur%2C%20or%20when%20the%20visitor%20asks%20for%20less%20transparency%2C%20the%20panels%20are%20plain%20dark%20grey.%0A-%20Small%20corrections%3A%20the%20edge%20of%20the%20saved%20ticket%2C%20the%20text%20of%20a%20dropdown%20on%20one%20line%2C%20and%20the%20links%20of%20an%20artist%20in%20French.%0A%0AOnly%20styles%20and%20notes%20change.%20No%20function%2C%20text%20or%20data%20is%20touched.%0A%0A%2A%2AChecked%2A%2A%0A-%20160%20frontend%20tests%20pass%2C%20lint%20has%20no%20error%2C%20the%20build%20passes.%0A-%2022%20pages%20in%20Chrome%2C%20on%20computer%20and%20phone%20sizes%2C%20in%20English%20and%20French%2C%20with%20sample%20data.%0A-%20Lowest%20text%20contrast%3A%205.19%20to%201.%20The%20limit%20is%204.5%20to%201.%0A%0A%2A%2ANot%20checked%3A%2A%2A%20Safari%2C%20Firefox%2C%20a%20real%20phone.%0A
- Waiting for Omar: create it and merge it. Start the next branch from `feat/clear-glass`, or from `main` after the merge.
- Next: Part 3, step 3.1, when Omar says so.

## 2027-01-01 03:37 | Clear glass panels, closed
- Omar merged pull request number 35 into `main`. Checked: `main` has every commit and the same files as `feat/clear-glass`.
- This entry is on `feat/clear-glass`, after the merge. Start the next branch from it, so it goes along with the next pull request.
- Next: Part 3, step 3.1 (host and cost). It waits for Omar.
