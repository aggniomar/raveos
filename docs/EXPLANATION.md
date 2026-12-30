# RaveOS explained

What each part does, why it was chosen, and each problem with its fix. Updated after every step.

## Development and live are separate (step 1.1)

There are now two settings files, and Git ignores both.

| File | Used by | Database |
|---|---|---|
| `.env.local` | `start-backend.ps1` | Empty MongoDB in Docker, on this PC |
| `.env` | `start-backend.ps1 -Live` | MongoDB Atlas, the live one |

**Problem N1.** Starting the project always read `.env`, so a simple test wrote to the live database.
**Fix.** The script uses `.env.local` and checks the address. If any part of it is not this PC, it stops. Going live needs the word `-Live`.

**Problem N2.** `application-local.yml` held real passwords inside the source folder, so they were packed in the built application.
**Fix.** The file moved to `config/`, outside the build, and now holds only local values. The build also skips any file with that name.

## Tests and automatic checks (step 1.2)

Every push to GitHub starts two workflows. A pull request shows their result, green or red.

| Workflow | What it checks |
|---|---|
| CI | Backend build and tests, frontend lint, tests and build, start script guard |
| Security | Secrets in any commit, known security alerts in the packages |

- **Backend tests** run the whole application on a real MongoDB that Docker creates and then removes. A pretend database would accept things the real one refuses.
- **Frontend tests** open the real pages in a simulated browser. Only the network is replaced.
- **ESLint** reads the code and finds common mistakes without running it.

## Spring Boot 4.2 (step 1.3)

Spring Boot 3.3 no longer received free security updates. Version 4.2 gets them until 31 December 2027.

**How we upgraded safely.** Before touching the version, 29 tests recorded how login, roles and events behave. Then the same tests ran on 3.5, 4.1 and 4.2. They showed two real breaks:

| Break | Fix |
|---|---|
| The database settings have a new name, `spring.mongodb.*` | Renamed. With the old name the application silently looked for a database on its own machine |
| Registration failed when an optional yes/no field was missing | A missing value means "no" again |

**One accepted alert.** The library that reads login tokens has an alert about *encrypted* tokens. RaveOS only accepts *signed* ones, so it is not affected. No fixed version exists yet. The exception is written in `backend/osv-scanner.toml` and ends on 31 March 2027, so it cannot be forgotten.

**Frontend packages.** Vite went from 5 to 8 and React Router from 6 to 7. The 8 security alerts (1 critical, 4 high, 3 moderate) are now 0. From now on the checks turn red for any high or critical alert, development tools included.

## Nights after midnight and Morocco time (step 1.4)

**The rule.** If the end time is earlier than the start time, the event ends the next day. It is written once, in `Event.java` (`startsAt`, `endsAt`, `overlaps`, `hasEnded`), and everything uses it. The screens have the same rule in `clubTime.js`.

| Before | Now |
|---|---|
| 22:00 to 05:00 was refused | Accepted, and the form says "Ends the next day" |
| An artist playing until 05:00 could be booked at 03:00 | Refused |
| Equipment was free again at midnight | Taken until the night ends. It also stays with one event per date, as before |
| The night disappeared from the site at midnight | Visible until its real end |

**Morocco changed its clock.** Since 20 September 2026, Morocco is on GMT all year. The Java on this PC (17.0.20.1) was released before that and is one hour ahead. `ClubTime.java` detects an outdated Java and corrects it, so the application is right either way.

**Dates could move by one day.** Dates were saved using the computer's own time zone. A night saved on this PC on 12 March was stored as "11 March, 23:00 GMT", and a server on GMT, such as Azure, would have shown 11 March. Dates are now saved in GMT, and the older records are still read on the right day.

## Security, login and uploads (step 1.5)

| Before | Now |
|---|---|
| An old or broken token gave an error, and the site stayed half signed in | 401 "Please sign in again", and the site signs out cleanly |
| The login message told strangers whether an account existed | Always "Invalid email or password" |
| Unlimited password attempts | Limited. The visitor can try again later |
| A stolen token worked until it expired, even after a new password | It stops at once |
| Events and artists needed an account | Open to everyone, with public information only |
| Anyone could create a pending STAFF account | That route is gone |
| Any signed-in user could upload, and the browser said what the file was | Administrators, managers and artists only, and the server checks the file itself |

**Why a version number in the token.** The server does not keep a list of tokens. It compares the number in the token with the one in the account. Raising the account's number refuses all older tokens, with nothing to clean up.

**Artist applications have no photo any more.** Someone who applies is not an artist yet, so they cannot upload. They add the photo after approval.

**Why Cloudinary online.** Free hosts erase their disk at each restart. The code is tested with a fake server. It has never spoken to the real Cloudinary: that needs an account, in Part 3.

## Personal data (step 1.6)

| Before | Now |
|---|---|
| Tickets were found by email, so taking someone's old email showed their tickets | Found by account |
| Anyone could change their own email without proof | Only an administrator can |
| The export left out the artist application and listing | Included |
| Deleting an account left the application, listing, phone and picture | Deleted too, and the name disappears from the activity list |
| The activity list named customers | It says "a customer account". Colleagues are still named |
| "12 months" and "5 years" were only words in the privacy policy (N7) | The database erases the records itself |
| Nobody could see how long a deletion request had waited | The Users page shows requests first, with their date limit |

**Why the database erases old records.** The free host sleeps, so a timer in the application would not be reliable. MongoDB checks every minute, whatever the application does.

**Who deletes an account.** An administrator still presses the button. The 30 days are a promise shown on the Users page, not an automatic deletion.

**What stays.** An artist's stage name stays in the requests other customers made for them. The privacy policy now says so.

## Counts, prices and speed (step 1.7)

| Before | Now |
|---|---|
| Two people could buy the last seat at the same moment | 50 requests for the last seat give exactly 1 ticket |
| Moving a ticket corrected only the new event | Both events are corrected |
| Cancelling an event left its tickets valid | They are cancelled too, and the window says so first |
| Deleting an event left its tickets behind | Refused: cancel the event instead |
| Events without prices received 25, 45 and 90 | An empty price means "not on sale", 0 means free |
| An unknown ticket type was sold as Standard | Refused |
| Euros on many screens | Dirhams everywhere. The amounts themselves were not converted |
| Long lists loaded everything, with extra database reads for each row | Pages of 25, and the same number of reads whatever the length |

**Why a counter on the event.** Counting the tickets and then adding one leaves a small gap where two people both see a free seat. The database now checks and adds in one single operation, so that gap does not exist.

**Seats taken and attendance are two numbers.** Seats taken come from the tickets. Attendance is what a manager types after the night. Before, one overwrote the other.

## Reserving with WhatsApp (step 1.8)

| Who | What they do |
|---|---|
| Visitor | Chooses a ticket, fills in name and phone, checks the summary, presses "Confirm on WhatsApp" |
| Server | Calculates the price, holds the seats, gives a reference such as RC-7K4P2M |
| WhatsApp | Opens with the message already written. The visitor presses Send |
| Team | Finds the reference on the Reservations page, confirms or cancels, then lets people in at the door |

**The reservation is saved before WhatsApp opens.** WhatsApp cannot tell us whether the visitor pressed Send. This way the booking is never lost, even if the window is blocked: the page keeps the reference and a button to open WhatsApp again.

**Seats are held for 24 hours.** After that they are free again. No timer is needed: the application looks for finished holds each time someone reserves, opens a public event page, or opens the staff lists.

**A late confirmation is possible** if the seats are still free. If someone else took them, it is refused.

**A double click gives one reservation.** The page sends a random key with the order. The server recognises the same key and gives the same answer.

**A group can arrive in parts.** Staff say how many people come in now. If another door has just let some of them in, the screen is refreshed first, so nobody is counted twice.

**Why reservations are tickets with a reference.** The seat count, event cancellation, data export and five-year deletion already work on tickets, so they cover reservations too.

**The number is a setting, `WHATSAPP_NUMBER`.** It is empty until step 3.7. Until then the page shows the reference without a WhatsApp button.

## Asking for an artist with WhatsApp (step 1.9)

The form and the login stay the same. Once the request is saved, the customer sees a reference such as RA-7K4P2M and a button that opens WhatsApp with the message ready: reference, artist, date and place.

**A button, and not a window that opens by itself.** Browsers often block windows that open by themselves. They do not block a normal link that the person presses.

**The link can be used again.** It stays under "Your requests" until the team accepts or refuses.

**Only the person who asked gets the link.** The team sees the reference in the Bookings page, so they can match it with the WhatsApp message.

**No email or phone number is added to the message.** The team reads them in the back office. The place is copied as the customer typed it.

## No more demo data (step 1.10)

**Problems #7 and #8.** Seven classes wrote to the database when the application started. One added a fake club. Five others ran every time and filled in real records: an artist without a price got 500, and a night without a photo got a stock photo, a theme and rules.
**Fix.** Those six are deleted. The seventh creates the first administrator and nothing else.

**Problem #10.** The manager and staff accounts came from a settings file.
**Fix.** They are created on the Users page, like every other account.

**The first administrator does not come back.** Before, changing the administrator's email made the next start create the old account again, with the old password. Now nothing is created while an administrator exists.

**Problem #9.** Artists and nights without a photo showed a stranger's photo from the internet.
**Fix.** They show the club's logo until a real photo is added.

**An empty site still makes sense.** The dashboard says "No revenue yet" instead of drawing empty charts, and the artist application no longer suggests a price of 500.

## Final review of Part 1 (step 1.11)

The review read the code again as a whole and found five problems. Each got a failing test before its fix.

| Before | Now |
|---|---|
| Moving an event to another night, or opening a cancelled one again, could book its artist twice | Refused, with the name of the other event |
| The only active administrator could give up the role if a disabled administrator existed. Nobody could then manage users | Refused until another active administrator exists |
| Five refused reservations, for example on a full night, blocked a phone number for the day | Only saved reservations count |
| Choosing CANCELLED in the event form cancelled every reservation without a warning | The same question as the Cancel button |
| A long password with accents gave a server error | A clear message: it is too long |

## Shared styles and two languages (step 2.3)

**Two looks side by side.** The site changes page by page, so the old and the new styles must live together. The old file sits in a CSS layer: when both speak about the same thing, the new one wins.

**Why the server messages needed care (#23).** The server only answers in English. A French visitor now reads a translation, or a general French text when a message has none. A test fails if the server changes one of the translated sentences.

**Labels of the register form.** They were not linked to their fields, so a screen reader did not name them. They are now, and a missing email shows a message.
