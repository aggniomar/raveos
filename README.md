# RaveOS

RaveOS is a web platform for managing an electronic music club's events. It was built during my 4th-year engineering internship (EMSI, 4IIR) at **Rave Club Morocco** in Kénitra, from July 15 to August 31, 2026.

The club used to run its nights through spreadsheets, messages and manual follow-ups. RaveOS replaces that with a single source of truth for events, artists, equipment, bookings and tickets. Its business rules run on the server: artist scheduling conflicts, venue capacity, and equipment stock on a given date.

## Features

**Public portal (raver / artist)**
- **Discover:** the club identity, upcoming raves and news.
- **Join a party:** browse open events, reserve up to 6 seats without an account, and confirm on WhatsApp.
- **Book an artist:** send a booking request to a DJ or artist.
- **Become an artist:** apply for an artist profile, which staff then approve or reject.
- **Privacy & account:** consent, personal data export and update, and account deletion requests.

**Back-office (staff / manager / admin)**
- **Events:** CRUD, calendar view, equipment needs per event and capacity tracking.
- **Artists:** profiles, pricing, booking requests and artist applications.
- **Equipment:** inventory with availability by date.
- **Reservations:** confirm, cancel, and admit people at the door.
- **Bookings and tickets:** status workflows.
- **Dashboard:** KPIs and charts (Chart.js).
- **Users, roles and activity log.**

**Roles:** `USER` (raver), `ARTIST`, `STAFF`, `MANAGER`, `ADMIN`. Access is enforced on both the API (Spring Security) and the routes (React).

## Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 18, Vite 8, React Router 7, Axios, React Hook Form, Chart.js |
| Backend  | Spring Boot 4.2, Java 17, Spring Security, JWT (jjwt), Bean Validation, Lombok |
| Database | MongoDB (Atlas or local) with Spring Data MongoDB |
| Design   | UML (PlantUML): use cases, sequences, classes, data model |

![Architecture](docs/diagrams/fig-architecture.png)

## Project structure

```
backend/    Spring Boot API (one package per feature: controller, dto, entity, repository, service)
frontend/   React + Vite single-page app
docs/       Report (PDF), UML diagrams, screenshots, logos
scripts/    PowerShell helpers to start each part
```

## Getting started

**Prerequisites:** Java 17, Node.js 22+ and Docker Desktop (running). Maven is not needed, because the backend ships with the Maven wrapper.

1. **Run the backend** (on http://localhost:8080):
   ```powershell
   ./scripts/start-backend.ps1
   ```
   The first run creates `.env.local` with random secrets and starts an empty MongoDB in Docker (port 27018). The script refuses any database that is not on this PC.

2. **Use the live settings only on purpose.** `./scripts/start-backend.ps1 -Live` reads `.env` (see `.env.example`) and can write to the live database.

3. **Run the frontend** (on http://localhost:5173, with `/api` proxied to the backend):
   ```powershell
   ./scripts/start-frontend.ps1
   ```
   Or manually:
   ```bash
   cd frontend && npm install && npm run dev
   ```

4. **Log in** with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env.local`.

To empty the local database: `docker compose down -v`.

**Production build:** `cd backend && ./mvnw -DskipTests package` and `cd frontend && npm run build`.

## Documentation

- [Internship report (French, PDF)](docs/Rapport_RaveOS_AGGNI_OMAR.pdf)
- UML diagrams: [`docs/diagrams`](docs/diagrams)

## Limitations and next steps

Online payment, QR-code check-in, automatic emails and automated tests were out of scope for the internship. They are the planned next steps, and none of them requires changing the architecture.

## Author

**Omar Aggni**, 4th-year Computer Science and Networks Engineering student at EMSI.
Internship supervisor: M. Hamza Baycha, Rave Club Morocco.
