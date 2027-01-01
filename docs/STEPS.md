# RaveOS: the plan, step by step

Status: **APPROVED by Omar on 30 December 2026. Part 1 is done and approved. Part 2 is done (steps 2.1 to 2.7). On 31 December 2026 Omar asked for a new look: steps 2.8 to 2.29, before Part 3. They are done and merged. Next: Part 3, step 3.1, when Omar says so.**
Status marks: `[ ]` to do, `[~]` in progress, `[x]` done and checked, `STOP` = wait for Omar.

## 0. Start here (new chat)

"Get to work" means: do the first step that is not `[x]`, then continue to the next one until a **STOP**. "Do 1.1 to 1.4" means exactly those steps.

1. Read this file, then the last entry of `PROGRESS.md`, then `ARCHITECTURE.md`. The background is in `D:\RAVE LIVE\PROMPT-GO-LIVE.md`.
2. **This file wins over the prompt** where they differ. The differences are in section 2.
3. Work only in `D:\RAVE LIVE\Stage`. Start the application with `scripts/start-backend.ps1` and `scripts/start-frontend.ps1`: they use the local database. Never use `-Live` without Omar's yes: it can write to the live database.
4. In Part 2, also read `DESIGN.md` (the approved look) and `D:\RAVE LIVE\WORKFLOW.md` (the way of working).
5. After each step: tests pass, tick the step here, update `ARCHITECTURE.md` and `EXPLANATION.md` if they changed, add a dated entry to `PROGRESS.md`.

**Part 2**
- One step per chat, then a new chat for the next one. The way of working is in `D:\RAVE LIVE\WORKFLOW.md`. This wins over "continue to the next one" above.
- Omar approved 2.2, 2.4 and 2.7 in advance on 30 December 2026. At these points the work is checked against `DESIGN.md`, the result is written in `PROGRESS.md`, and the next step starts without waiting.
- This does not cover Part 3, money, live data or merging: Omar still merges the pull requests.

**Working without Omar**
- Git access to the private repo was tested on 30 December 2026.
- Start Docker Desktop if it is not running: `C:\Users\PC\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe`.
- One branch per topic. Commit and push the branch. Start the next branch from the previous one, so nothing waits for a merge. Never push directly to `main`.
- `gh` is not installed: for each branch, put the pull request link, title and text in `PROGRESS.md`. Omar opens and merges them in order. Before starting, check that the last commit of the previous branch is in `main`.
- Commits use the Git user already configured and follow the naming rules in section 8 of the prompt.
- Stop early only for: a secret found in Git, anything that costs money, deleting live data, or a choice that changes what gets built.

**Only Omar can do**
- [x] Replace the exposed database password, JWT secret and admin password (steps in `REPLACE-SECRETS.md`). Does not block Part 1, but must be done before 3.3.
- [ ] Open and merge the pull requests.
- [ ] Answer at each STOP, and give the WhatsApp number at step 3.7.

## 1. The big picture

| Part | Goal | Finished when |
|---|---|---|
| **1. Fix** | Every bug fixed, tests and checks in place, WhatsApp booking working, demo data gone | A visitor can reserve on a plain page and staff can confirm it, with all tests green |
| **2. Front end** | New look, front page first, then every page | Omar has approved every page on phone and desktop |
| **3. Deployment** | Online, monitored, backed up, handed over | A real booking works on the live site from a phone |

We do them in this order, and one step at a time inside each part.

### The two folders

| Folder | GitHub repo | Use |
|---|---|---|
| `D:\RAVE LIVE\Stage` | `aggniomar/raveos` (private) | All the work happens here |
| `D:\RAVE LIVE\_published\raveos-showcase` | `aggniomar/raveos-showcase` (public) | For recruiters. Not touched until step 3.8 |

### Change from the prompt

The prompt asked for a hosting trial before the bug fixes. Omar now wants deployment last, so the trial opens Part 3.
Part 1 keeps one small, read-only check that Azure allows Container Apps on the student subscription (step 1.2). It creates nothing.

## 2. Decisions (Omar, 30 December 2026)

| # | Subject | Decision |
|---|---|---|
| D1 | Host | Azure, with the same student subscription as FlowLens. Reference: `D:\PFA_5th\flowlens\docs\06-deploiement.md`. RaveOS gets its own resource group and Container App. It does not go on the FlowLens server, whose memory is nearly full. The subscription allows only five regions; FlowLens uses Austria East |
| D2 | WhatsApp number | Added last, at step 3.7, after the build and the deployment. Until then it is an empty setting |
| D3 | Languages | English by default, with a switch to French, on the whole site |
| D4 | Club website | `rave.ma` is the correct one. Replace the `raveclub.ma` links with it. Most of its content has been removed, so it gives style more than text. **In doubt since step 2.1:** it looks like another organisation (`CONTENT.md`), so no website is linked until Omar confirms |
| D5 | Club content | Reuse what the project already has (`frontend/src/data/raveClub.js`, replaced by `frontend/src/content` in step 2.4), team members included. Contacts and address are checked at step 3.7 |
| D6 | Artist requests | Also go through WhatsApp (step 1.9). Not complicated: it reuses the ticket booking work |
| D7 | `docs/` | Stays in the private repo and is updated with the code, because this is the repo we keep working in. This replaces section 9 of the prompt. Never put a secret in it. The public showcase repo never gets it |
| D8 | Spring Boot | 4.2, the version with free support until 31 December 2027. Omar said "4.1", but 4.1 stops on 31 July 2027. The upgrade passes through 4.1, so stopping there stays possible |
| D9 | Look | Black and white glassmorphism, minimalist, professional. No decorative icons, no sliding. Approved with 22 mockups: `DESIGN.md` |

## 3. What the check found

**Confirmed from the prompt**
- `Stage` is the copy to use. The application code in `D:\S-complet\Stage` is the same apart from the main class file, and it is older, with no Git history.
- `aggniomar/raveos` is not visible to the public. The database address, JWT secret and passwords in the current `.env` never appear in its history.
- Every code problem that was marked **[read]** and re-read today is really in the code. Each still gets a failing test before its fix.

**New: not in the prompt.** Each one is in the step shown and gets fixed there, with a test.

| # | Problem | Fixed in |
|---|---|---|
| N1 | `scripts/start-backend.ps1` loads `.env`, so simply starting the project writes to the live database | 1.1 |
| N2 | A second file holds real secrets: `backend/src/main/resources/application-local.yml`. Git ignores it, but it would be packed inside the built application | 1.1 |
| N3 | Moving a ticket from one event to another updates only the new event's count. The old event stays wrong | 1.7 |
| N4 | Cancelling or deleting an event leaves its tickets VALID | 1.7 |
| N5 | The public event answer includes the equipment list and attendance figures. Harmless behind a login, wrong once the page is public | 1.5 |
| N6 | `/api/auth/register` lets anyone on the internet create a pending STAFF account. The website does not use it | 1.5 |
| N7 | The privacy policy promises deletion within 30 days and 12 months of activity history. Nothing in the code does this | 1.6 |
| N8 | An unknown ticket type is silently sold as STANDARD | 1.7 |
| N9 | A host that sleeps cannot run a timer reliably, so "expires after 24 hours" cannot depend on one | 1.8 |

---

## PART 1. Fix everything

Rule for each fix: write a test that fails, fix the code, see it pass, open a pull request, Omar merges.
Item numbers (#1 to #25) refer to section 3 of the prompt.

### 1.1 Safe start `[x]`
Branch `chore/safe-start`
- Local MongoDB in Docker for development, a separate settings file for it, and the start script refuses the live database by default (N1).
- Remove secrets from `application-local.yml` and keep it out of the build (N2).
- Commit the new files in `docs/` (D7), after checking they hold no secret.
- Write the steps for Omar to replace the database password, JWT secret and admin password (#5). Do not wait for it.
- **Check:** the app starts with an empty local database, and nothing connects to Atlas.

### 1.2 Tests and automatic checks `[x]`
Branch `chore/ci`
- Backend: JUnit with a real MongoDB in a container. Frontend: Vitest, Testing Library, ESLint (#18).
- GitHub Actions on every pushed branch and pull request: build, tests, lint, dependency check, secret check. Model: the FlowLens workflows.
- Read-only check that the Azure subscription allows Container Apps, and in which region.
- **Check:** a deliberately broken test turns the pull request red.

### 1.3 Upgrades `[x]`
Branches `chore/spring-boot`, `chore/frontend-deps`
- First write tests for login, roles and events as they work today, so the upgrade cannot break them unseen.
- Spring Boot 3.3 to 3.5, then 4.1, then 4.2 (#19, D8). Vite and React Router (#20).
- If the Spring upgrade drags on: stay on the last version that passes, write it in `PROGRESS.md`, and continue.
- **Check:** tests green, `npm audit` shows no critical or high alert.

### 1.4 Nights after midnight and Morocco time `[x]`
Branch `fix/night-events`
- An end time earlier than the start time means the next day (#2). Equal times are refused.
- One shared "when does it start and end" rule, used by events, artist clashes, equipment, calendar and dashboard.
- Clock set to `Africa/Casablanca` everywhere. A night stays visible until it really ends (#12).
- **Check:** 22:00 to 05:00 is accepted. An artist playing until 05:00 cannot be booked at 03:00 the next day. At 01:00 the night is still listed.

### 1.5 Security and login `[x]`
Branches `fix/auth`, `fix/uploads`
- Expired, invalid or orphan tokens return 401 and sign the user out cleanly (#13).
- Same login message whatever the account state, and an attempt limit (#15).
- "Change my password", reset by an administrator, and tokens that stop working after a password change or deactivation (#16).
- Log unexpected errors, without personal data (#14).
- Public pages open without login, with a public event answer holding only public fields (#3, N5). Close the staff sign-up route (N6).
- Uploads: staff, and artists for their own profile, only. Check the real file content, limit the number (#6). Storage behind one interface: disk for development, Cloudinary for production.
- **Check:** one test per role and per route: who may enter, who may not.

### 1.6 Personal data `[x]`
Branch `fix/personal-data`
- Link tickets to the account, not the email. Block email changes for now (#4).
- Make the privacy policy and the application agree: either do what it promises or change the text (N7).
- **Check:** a user who takes someone else's email sees none of their tickets.
- **Design:**
  - Add `Ticket.userId`. Export and account deletion use it, never the email. Old tickets are not linked by email.
  - Remove the email from `PersonalProfileRequest` and make the field read-only. An administrator can still change it.
  - The export also holds the artist application and listing. Deletion also covers both, the uploaded picture, and the name in the activity list ("Deleted user"). Stop writing customer names in activity titles.
  - The picture needs a new `delete(url)` in `ImageStorage` (disk, and Cloudinary `image/destroy`). It must ignore addresses that are not ours.
  - MongoDB deletes old records by itself (TTL indexes): activity after 365 days, tickets and artist requests after 5 years.
  - The Users page shows deletion requests first, with the date limit (request + 30 days).

### 1.7 Correct counts, prices and speed `[x]`
Branch `fix/capacity-and-data`
- Seats reserved in one indivisible database operation, so they cannot be oversold (#11).
- Correct counts when a ticket moves (N3). Cancelled event: tickets cancelled. Event with tickets: cannot be deleted (N4).
- No invented prices (#17): a ticket type without a price is not on sale.
- Dirhams through one shared formatting function (#22). Existing amounts are not converted.
- Pages for long lists, indexes, no query per row (#21).
- **Check:** 50 simultaneous requests for the last seat give exactly 1 ticket.
- **Design:**
  - `Event.reservedSeats`, changed only by a new `SeatService` that uses `MongoTemplate`: reserve (only if enough seats and the event is open), release, and a first count from the tickets when the field is empty.
  - Event update and cancel change only their own fields and never save the whole event, or they would overwrite the counter. The capacity cannot go below the reserved seats.
  - Moving a ticket: reserve on the new event, change the ticket only if nobody else did, release on the old one.
  - Cancelling, also by changing the status in the form, cancels PENDING and VALID tickets. After saving a ticket, check again that the event is still open.
  - Empty price = not on sale, 0 = free. Remove the 25/45/90 default prices of the event form and those of `EventExperienceInitializer`. N8 is in the same function: fix it here.
  - The attendance typed by managers stays apart from the seat count.
  - Dirhams: one `frontend/src/utils/money.js`. The euro sign is in about 12 screens: search for it.
  - Pages for tickets (search on the server), users, artist requests and activity.

### 1.8 WhatsApp booking `[x]`
Branches `feat/reservation-api`, `feat/reservation-pages`
- Working pages with simple styling. Part 2 makes them beautiful (#1).
- Server: price calculated by the server, random reference, 6 tickets maximum, request limit, unknown ticket type refused (N8), refused for past, cancelled or full events.
- PENDING holds the seats for 24 hours. Expired holds are released whenever someone reserves or staff open the list, so no timer is needed (N9).
- Visitor: ticket, form, summary, WhatsApp, then a page with the reference and a button to open WhatsApp again.
- Back office: pending list, search by reference, confirm, cancel, and admit at the door. A booking of 4 can arrive in two groups.
- The number is a setting (D2). While it is empty, the reservation is still saved and the page shows the reference without a WhatsApp button. Use a clearly fake number in tests.
- **Check:** the full path in a browser, blocked WhatsApp window, double click, expiry, late confirmation when seats are gone.
- **Design:**
  - `POST /api/reservations`, public: event, ticket type, quantity 1 to 6, name, phone, privacy accepted, and a `requestKey` made by the page, so a double click gives one reservation.
  - Reference `RC-XXXXXX`, random, without letters that look alike. The hold ends after 24 hours or at the end of the event, whichever comes first.
  - Limits with the existing `RateLimiter`: 20 per hour per address, 5 per day per phone.
  - No public search by reference. The page keeps the answer in `sessionStorage`.
  - Staff: confirm (an expired one only if seats are free, otherwise 409), cancel (not once people are inside), admit `{people, alreadyAdmitted}` so two doors cannot count the same group twice.
  - Setting `WHATSAPP_NUMBER`, empty by default. French message as in section 4 of the prompt, without email or phone in the link.
  - Remove `/api/tickets/public`. Update `AccessRulesTest`: it fails when a route has no rule.

### 1.9 Artist requests through WhatsApp `[x]`
Branch `feat/artist-request-whatsapp`
- Keep the current form and login. The request is saved first, then a button opens WhatsApp with the artist, date, place and reference already written.
- Reuse the message builder, the number setting and the "open again" page from 1.8. Staff still accept or refuse in the back office.
- **Check:** request saved even if WhatsApp is blocked. No email or phone number in the link.
- **Design:** reference `RA-XXXXXX`. The link is given only to the person who asked, also in their request list while it is PENDING. Limit of 10 requests per day per user.

### 1.10 Remove demo data `[x]`
Branch `chore/remove-demo-data`
- Delete the demo seeder and the five other startup writers (#7, #8), the stock photos (#9), and the manager and staff accounts. Keep only the first administrator (#10).
- Show Omar what each live collection contains and what would go. Export a backup outside Git.
- **STOP:** delete from the live database only after Omar's yes.
- **Check:** every page still makes sense when empty. Restarting the app writes nothing.

### 1.11 Close Part 1 `[x]`
- [x] Full review and full test run. Update `ARCHITECTURE.md`, `EXPLANATION.md` and `PROGRESS.md`.
- [x] **STOP:** Omar approved Part 1 on 30 December 2026.

---

## PART 2. The front end

### 2.1 Content `[x]`
Branch `feat/content`. Result: `CONTENT.md`
- Start from the project's own content (D5) and the style of `rave.ma` and Instagram. Instagram shows only the profile without a login, so Omar provides any extra photos. Without them, go on with the project's photos. Only photos we may use (#24).
- Texts in English and French.
- **Check:** a list of texts and photos for each public page, with nothing invented about the club.

### 2.2 Front page design `[x]`
Branch `feat/front-page-design`. Result: `design/front-page.html` and the values in `DESIGN.md`
- The direction is chosen (D9), so no more choice between 2 or 3. Turn it into one precise front page design, phone first, with the real logo, texts and photos.
- The next night and the booking button are visible without scrolling. Exact colours, sizes, spacing and glass values go in `DESIGN.md`.
- Superdesign is optional. Never use paid credits without Omar's yes.
- **Check (approved in advance):** a page that opens in the browser at phone and desktop size and follows `DESIGN.md`.

### 2.3 Foundations `[x]`
Branch `feat/design-system`. Result: `frontend/src/styles`, `design/components.html` and `frontend/src/content/language.js`
- Colours, type, spacing, buttons, forms, cards. Replace the 5,035-line `index.css` with small files, page by page.
- English and French texts in one place, English by default, with a visible switch (#23, D3).

### 2.4 Front page `[x]`
Branch `feat/front-page`. Result: `frontend/src/pages/customer/FrontPage.jsx`
- Build the chosen direction. Compress the 9 MB of images and split the 580 kB JavaScript file.
- **Check (approved in advance):** compare it with `DESIGN.md` on phone and desktop, then the other pages can start.

### 2.5 Public pages `[x]`
Branches, in merge order: `feat/nights-and-reserve`, `feat/reservation-saved`, `feat/artists-page`, `feat/login-register`, `feat/account-page`, `feat/privacy-policy`
One pull request each: event and booking, reservation confirmed, artists and artist request, login and register, account, privacy policy (new form, WhatsApp and image host included, #25).

### 2.6 Back office `[x]`
Branches, in merge order: `feat/reservations-and-door`, `feat/back-office-dashboard`, `feat/events-and-calendar`, `feat/artists-and-applications`, `feat/artist-bookings`, `feat/equipment`, `feat/users-activity-settings`
One pull request each: reservations and door, dashboard, events and calendar, artists and applications, artist bookings, equipment, users, activity, settings.

For every page: phone and desktop, empty, loading and error states, wording, keyboard, speed. Omar gets a short list each time.

### 2.7 Close Part 2 `[x]`
Branch `fix/full-path-test`. Result: last entry of `PROGRESS.md`
- Full path tested in a browser at phone and desktop sizes. Approved in advance if every check passes. Give Omar the result and the list of pull requests to merge. Part 3 waits for him.

---

### New look, one page per chat (steps 2.8 to 2.29)

Omar confirmed this look on 31 December 2026: `DESIGN.md`, part "The new look". Only the look changes: every function, text and rule of the site stays.

- One page per chat, in this order. All steps are commits on the same branch, `feat/new-look`, so `main` never has two looks at once.
- Two pull requests only: one after 2.16 (public pages), one after 2.29 (back office). For the second one, continue on `feat/new-look-office`, started from the end of the first.
- Each page: phone and desktop, English and French, empty, loading and error states, keyboard, contrast of 4.5 to 1, tests and lint pass. Screenshots go in `D:\RAVE LIVE\mockups\new-look-built`, outside Git.

### 2.8 Shared look and front page `[x]` **STOP**
- Shared parts in `frontend/src/styles` and `frontend/src/components`: values, panel, buttons, header without a box, falling particles, parts that fade in.
- The front page, `/home`.
- Write the final values in `DESIGN.md`.
- **STOP:** Omar looks at the screenshots and approves before 2.9, because every other page copies this one.

### 2.9 Nights `[x]`
- `/join-party`

### 2.10 Reserve a night `[x]`
- `/reserve/:eventId`

### 2.11 Reservation saved `[x]`
- `/reservation`

### 2.12 Book an artist `[x]`
- `/book-artist`, with the artist application and profile forms

### 2.13 Login `[x]`
- `/login`

### 2.14 Register `[x]`
- `/register`

### 2.15 Account `[x]`
- `/privacy-account`, and `/unauthorized`

### 2.16 Privacy policy `[x]`
- `/privacy`
- Then the first pull request: the public pages.

### 2.17 Back office menu and dashboard `[x]`
- `/dashboard`, and the parts every back office page shares: menu, search, title, table, window

### 2.18 Reservations and door `[x]`
- `/reservations`

### 2.19 Tickets `[x]`
- `/tickets`

### 2.20 Events `[x]`
- `/events`, with details and form

### 2.21 Calendar `[x]`
- `/calendar`

### 2.22 Equipment `[x]`
- `/equipment`

### 2.23 Artists `[x]`
- `/artists`

### 2.24 Artist applications `[x]`
- `/artist-applications`

### 2.25 Artist bookings `[x]`
- `/bookings`, for the team and for an artist

### 2.26 Users `[x]`
- `/users`

### 2.27 Activity `[x]`
- `/activity`

### 2.28 Settings `[x]`
- `/settings`

### 2.29 Close the new look `[x]`
- Steps 2.21 to 2.28 are built, but not yet looked at in a browser: that check is part of this step.
- Every page once more, from 360 to 1440 px, in both languages: same sizes, same panels, nothing left of the old look. Remove unused styles.
- Then the second pull request: the back office. Part 3 waits for Omar.

## PART 3. Deployment

### 3.1 Confirm host and cost `[ ]`
- Same student subscription, new resource group (D1). Never touch `flowlens-rg`.
- Show the exact resources and expected cost (target: 0). Include where the image is stored: the code is private, so the image must be private too.
- **STOP:** nothing is created without Omar's yes.

### 3.2 One image `[ ]`
Branch `chore/docker`
- Dockerfile holding the site and the API, health check, no secret inside.
- **Check:** it starts locally with an empty database, within 1 GiB of memory.

### 3.3 Hosting trial `[ ]`
- Put it online with no real data. Measure the first slow visit after sleep, and check visitor addresses are read correctly for the request limits.

### 3.4 Automatic deployment `[ ]`
Branch `chore/cd`
- After green checks on `main`: build, test the image, wait for Omar's approval, deploy, check that the new version answers.
- Secrets in GitHub and Azure only. **Omar types them.**

### 3.5 Protection `[ ]`
- HTTPS, security headers, spending alert, database backup, and one real restore test. Atlas Free has no included backup.
- Review Atlas access: it allows every address, and a second database user has full rights.

### 3.6 Go live `[ ]`
- **STOP:** Omar's yes, then deploy.
- **Check on the live site:** a reservation is saved, staff can confirm it, and one night ends after midnight.

### 3.7 WhatsApp number and club confirmation `[ ]`
- **STOP:** Omar gives the confirmed number (the project has `+212 718-638-801`; `rave.ma` shows `+212 8 08 59 92 34`). Set it in the configuration: no code change.
- Omar confirms the public email (`Contact@raveclub.ma` uses a domain that no longer loads), the email of the privacy policy (`privacy@raveos.com`, not known to be ours) and the address ("135 W 46nd Street, Kenitra" looks like template text).
- Omar answers the four questions at the end of `CONTENT.md`: website, origin of the photos, team, payment and age.
- **Check:** ticket booking and artist request on a real phone, up to the WhatsApp message.
- Share the link publicly only after this step.

### 3.8 Handover and showcase `[ ]`
- README, and a short guide for the club's team.
- Update `raveos-showcase`: new screenshots, true features, live link. No source code, secrets or personal data.
- **STOP:** Omar sees it before it is pushed.

---

## If time is short

Smallest safe version to go live: all of Part 1, then 2.1 to 2.4 plus the booking and login pages, then 3.1 to 3.7.
Security fixes and tests are never skipped.
