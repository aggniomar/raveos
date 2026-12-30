# RaveOS: architecture

Status: target approved on 30 December 2026, not built yet. "Today" describes the code on 30 December 2026. "Target" is what the plan builds.

## Today

```text
Browser (React 18, Vite)  --/api, JWT-->  Spring Boot 4.2, Java 17  -->  MongoDB Atlas "raveos" (live)
                                               |
                                               +--> images on the server's disk
```

One backend package per feature: event, ticket, booking, artist, artistrequest, artistapplication, equipment, user, upload, dashboard, activity.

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

## Reservation

```text
             staff confirm             at the door
  PENDING ------------------> VALID ------------------> USED
     |                          |
     | 24 hours                 | staff cancel
     v                          v
  EXPIRED                   CANCELLED   (also possible from PENDING)
```

- One reservation is one record: reference, event, type, quantity, people already admitted, unit price, total, name, phone, status, expiry date.
- PENDING, VALID and USED occupy seats. EXPIRED and CANCELLED do not.
- Each event keeps a count of reserved seats. A reservation adds to it only if enough seats remain, in a single database operation.
- Each status change releases seats once only, even if two people click at the same time.
- Expired holds are released when someone reserves or staff open the list, because the free host sleeps and cannot run a reliable timer.
- Confirming an expired reservation is allowed only if seats are still free.

### Ways considered

| Way | Good | Bad |
|---|---|---|
| **Seat counter on the event, one database operation (recommended)** | Simple, fast, cannot oversell | The counter must be kept right on every status change |
| Database transaction that counts tickets | No counter to maintain | Two simultaneous transactions can still both see the last seat unless they also write to a shared record |
| Lock inside the application | Very little code | Fails as soon as two copies of the application run |

## Event times

An event stores its date, start and end. If the end is earlier than the start, it ends the next day. This rule is in `Event.java` only. Built in step 1.4.

Everything uses `Africa/Casablanca` through one clock (`ClubTime.java`), which is GMT all year since 20 September 2026. Dates and times are saved in GMT, so they do not depend on where the server is.

## Pipeline

```text
branch --> pull request --> checks --> Omar merges --> build image --> test image --> Omar approves --> deploy --> health check
```
