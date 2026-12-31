# RaveOS: architecture

Status: Part 1 (the fixes) is built. "Today" describes the code at the end of Part 1, 30 December 2026. "Target" is the online version, built in Part 3.

## Today

```text
Browser (React 18, Vite)  --/api, JWT-->  Spring Boot 4.2, Java 17  -->  MongoDB Atlas "raveos" (live)
                                               |
                                               +--> images: disk (development) or Cloudinary (online)
```

One backend package per feature: event, ticket, reservation, booking, artist, artistrequest, artistapplication, equipment, user, upload, dashboard, activity.

Since step 1.1, development uses its own MongoDB in Docker (`compose.yaml`, port 27018). Only `start-backend.ps1 -Live` reaches Atlas.

## Target

```text
Phone or PC
   |
   v
Azure Container Apps (one image: site + API)  -->  MongoDB Atlas Free
   |                                          -->  Cloudinary (images)
   +-- button --> WhatsApp conversation with the club (tickets and artist requests)
```

## Roles

| Role | Can do |
|---|---|
| Visitor (new) | See events and artists, reserve |
| USER | Plus request an artist, apply to be an artist, manage own data |
| ARTIST | Plus own profile and requests |
| STAFF | Back office: reservations and door. Reads events, artists, equipment |
| MANAGER | Plus edits events, artists, equipment. Sees activity |
| ADMIN | Plus users |

Visitors can read events and artists since step 1.5, and reserve since step 1.8. `SecurityConfig.java` holds the rules, and `AccessRulesTest` tries every route with every role. A new route without a rule makes the test fail.

## Startup

Built in step 1.10.

- `DataInitializer` creates the first administrator from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, only when the database has no administrator. The application writes no other record at startup. MongoDB only gets its indexes.
- Every other account is created on the Users page.
- An artist or a night without a photo shows the club's logo (`frontend/src/utils/photos.js`).

## Login and uploads

Built in step 1.5.

- The login token holds the account id and a version number. Changing or resetting a password, or deactivating an account, raises the version, so older tokens stop working.
- Limits are counted in MongoDB (`rate_limits`, erased automatically), so they survive a restart: 10 logins per 15 minutes for one email and address, 100 for one address, 20 sign-ups per hour per address, 40 pictures per hour per user. Later steps reuse `RateLimiter.java`.
- Public pages get `PublicEventResponse` and `ArtistPublicResponse`, never the full record.
- `ImageStorage` has two versions, chosen by `UPLOAD_STORAGE`: `disk` or `cloudinary`. The type of a picture is read from its content.

## Personal data

Built in step 1.6.

- A ticket belongs to an account through `Ticket.userId`, never through its email. Tickets added by staff belong to no account. If staff give a ticket to another email, it leaves the account.
- `PersonalDataService` holds both the export and the deletion (`erase`), so they cover the same data.
- Deletion removes the artist application, the listing and its picture, and keeps tickets and artist requests without the person. If the picture storage refuses, the deletion stops there and can be tried again.
- `ImageStorage.delete` ignores addresses that are not ours. `UploadService.deleteUnused` also keeps a picture that an event, some equipment or another artist still uses.
- MongoDB erases old records by itself, from their creation date: activity after 365 days, tickets and artist requests after 5 years (1,826 days).

## Seats, prices and lists

Built in step 1.7.

- `Event.reservedSeats` holds the seats taken. Only `SeatService` changes it, with one database operation each time, so two people cannot get the last seat, even with two copies of the application.
- An event from before this step has no count. It is counted once from its tickets, the first time it is needed.
- Changing or cancelling an event writes only its own fields, never the counter. The capacity cannot go below the seats taken.
- Moving a ticket: reserve on the new event, change the ticket only if nobody else did, then release on the old one.
- Cancelling an event cancels its VALID tickets. USED tickets stay. After saving a ticket, the event is read again: if it was cancelled meanwhile, the ticket is cancelled too.
- An event with tickets, even cancelled ones, cannot be deleted.
- `enrolled` in the API is the seats taken. The attendance typed by managers is separate.
- Ticket types are EARLY_BIRD, STANDARD and VIP. Another type is refused. For visitors, an empty price means not on sale and 0 means free. Staff type the price of a ticket themselves.
- Tickets, users, artist requests and activity answer `{items, page, size, total}`: 25 by default, 100 at most. Totals of the tickets page come from `GET /api/tickets/stats`.
- Amounts are shown by `frontend/src/utils/money.js` only.

## Reservation

Built in step 1.8, on the seat counter of step 1.7.

```text
             staff confirm             at the door
  PENDING ------------------> VALID ------------------> USED
     |                          |
     | 24 hours                 | staff cancel
     v                          v
  EXPIRED                   CANCELLED   (also possible from PENDING)
```

- A reservation is a `Ticket` with a `reference`: one record for the whole group, with its quantity, people already admitted, unit price, total (`price`), name, phone and `expiresAt`. A ticket added by staff has no reference and counts for one person.
- `ReservationService` holds the rules. The tickets page shows reservations but cannot change them.
- PENDING, VALID and USED occupy seats. EXPIRED and CANCELLED do not.
- Every status change is one database operation that checks the old status, so seats are freed once only, even if two people click at the same time.
- A hold ends after 24 hours, or when the event ends if that is sooner. `SeatService.releaseExpired` runs when someone reserves, opens a public event page, or opens the staff lists, because the free host sleeps and cannot run a reliable timer.
- Confirming an expired reservation is allowed only if its seats are still free and the event is not over.
- At the door, staff send how many come in and how many were already inside. If the second number is out of date, the answer is 409, so two doors cannot count the same group twice.
- Cancelling an event cancels its reservations. A group that is partly inside becomes USED.

| Route | Who |
|---|---|
| `POST /api/reservations` | Everyone |
| `GET /api/reservations`, `POST .../{id}/confirm`, `/cancel`, `/admit` | STAFF, MANAGER, ADMIN |

- The page makes a `requestKey` for each order. The same key gives the same reservation, so a double click cannot reserve twice.
- Limits: 6 tickets per reservation, 20 attempts per hour for one address, 5 saved reservations per day for one phone. A refused one does not count for the phone.
- There is no public search by reference. The visitor's page keeps the answer in `sessionStorage`.
- `WhatsApp.java` builds the link from `WHATSAPP_NUMBER`. While it is empty, the link is null and the page shows only the reference. The message never holds a phone number or an email.

### Artist requests

- Same idea, with an account: `POST /api/artist-booking-requests` saves the request with a reference `RA-XXXXXX`, then the page shows a button that opens WhatsApp. Nothing opens by itself, so no browser can block it.
- The answer holds `whatsappUrl` only for the person who asked, and only while the request is PENDING. The team and the artist see the reference, never the link.
- The message holds the reference, artist, date and place. The email and the description stay in the back office.
- Limit: 10 saved requests per day for one account. A refused request does not count.
- `References.java` makes both kinds of reference, and `SavedReference.jsx` is the shared "reference and button" part of both screens.
- Requests made before this version have no reference, so no link.

### Ways considered

| Way | Good | Bad |
|---|---|---|
| **Seat counter on the event, one database operation (chosen, built)** | Simple, fast, cannot oversell | The counter must be kept right on every status change |
| Database transaction that counts tickets | No counter to maintain | Two simultaneous transactions can still both see the last seat unless they also write to a shared record |
| Lock inside the application | Very little code | Fails as soon as two copies of the application run |

## Event times

An event stores its date, start and end. If the end is earlier than the start, it ends the next day. This rule is in `Event.java` only. Built in step 1.4.

`ArtistCalendar.java` refuses an artist on two events at once. It runs when a booking is saved, when an event changes its time, and when a cancelled event opens again.

Everything uses `Africa/Casablanca` through one clock (`ClubTime.java`), which is GMT all year since 20 September 2026. Dates and times are saved in GMT, so they do not depend on where the server is.

## Pipeline

```text
branch --> pull request --> checks --> Omar merges --> build image --> test image --> Omar approves --> deploy --> health check
```

## Look and languages of the site

Built in step 2.3.

- `frontend/src/styles` holds the look in small files. `site.css` loads them. A page takes it with `class="site"`.
- The font Inter is hosted with the site. Visitors are not sent to Google.
- The texts are in `frontend/src/content/en.json` and `fr.json`. A page reads them with `useLanguage()`: `t("login.title")`, and `money`, `ticketPrice`, `fromPrice`, `formatDay`, `formatNight`, `formatMoment` in the chosen language. The choice stays in the browser (`raveos_language`). English is the default.
- The server only speaks English. `serverErrors.fr.json` translates the messages a visitor can meet. `serverError(error, text)` shows the translation, or the text of the page when there is none.
- `content.test.js` fails when a text is missing in one language, when the code uses a text that does not exist, or when the server no longer sends a translated message.

### Front page

Built in step 2.4.

- `FrontPage.jsx` is at `/home`. `/` sends staff to the dashboard and everyone else to `/home`.
- `Snow.jsx` draws the falling particles behind every page, once, in `App.jsx`. `FadeIn.jsx` is a part of a page that fades in when it comes on screen.
- `SiteHeader.jsx` (with the phone menu) and `SiteFooter.jsx` are for every public page. A page puts them inside `class="site"`, around its `<main id="main">`. Their styles are in `styles/header.css`.
- `SiteLayout.jsx` puts that header and footer around every other public page, once: only the page inside changes. The front page has its own, because its header lies on the photo. `/privacy-account` and `/unauthorized` are inside it too, behind `ProtectedRoute`.
- `/reserve/:eventId` is the page of one night: photos, facts and rules beside the form, then a summary before the reservation is sent. `ticketTypes.js` holds the rule for "can be reserved", used by the list, the front page and this page.
- `Field.jsx` holds the two form parts, `Field` and `Choice`, with their help, error and links for screen readers. Every new form uses them. `PhotoField.jsx` sends one photo.
- Errors stay in the page, next to what failed. A short message in the corner only says that something worked. `ToastContext.jsx` also asks the questions before a deletion.
- `PrivacyPolicy.jsx` says what the application really does. When stored data, a time limit or an outside service changes, change its texts (`privacy` in both languages) and the date in the file.
- `NextNight.jsx` reads `GET /api/events/public` and shows the first night to start. Reserve appears only when tickets are on sale and seats are left.
- Each page is its own JavaScript file, loaded when it is opened (`AppRoutes.jsx`). The front page is in the main file. If a page file is gone after an update of the site, `main.jsx` reloads the site once.
- `App.jsx` puts a new page at its top. Back and Forward keep their place.

### Back office

Built in step 2.6.

- `components/office/OfficeLayout.jsx` is around every page of the team: menu, search (Ctrl K), language and sign out. Under 1100 px the menu is a window. `/bookings` is the only page there that an artist can open: it then has the header and footer of the public site.
- `routes/access.js` says which role opens which page, and the menu reads the same list. The server checks every action again.
- `components/office` holds the shared parts: `Figures`, `Filters`, `ListState` (empty, loading, error), `Status`, `Pager`, `Dialog`, `Bars`, `PhotosField`. Their styles are in `styles/office.css`.
- Three small hooks in `utils`: `usePagedList` reads long lists page by page, `useLoaded` reads short ones, `useAction` runs one change, stops a second click and keeps the error for the page.
- An error stays in the page or in the open window, with what was typed. Only success is a short message in the corner. A deletion asks first, and names what will go.
- `label("ticketStatus", "VALID")` gives the word for a value of the server. `serverPatterns.fr.json` translates server sentences that hold a name or a number, as in the activity list.
- The charts are HTML and CSS with the numbers written. There is no chart library.
- The display choices of Settings stay in the browser (`uiPreferences.js`). `App.jsx` sets them on `<body>`, so they also count on the public pages.
