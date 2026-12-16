# RaveOS

RaveOS is a web platform for managing an electronic music club's events. It was built during my 4th-year engineering internship (EMSI, 4IIR) at **Rave Club Morocco** in Kénitra, from July 15 to August 31, 2026.

The club used to run its nights through spreadsheets, messages and manual follow-ups. RaveOS replaces that with a single source of truth for events, artists, equipment, bookings and tickets. Its business rules run on the server: artist scheduling conflicts, venue capacity, and equipment stock on a given date.

![Dashboard](docs/screenshots/dashboard.png)

## Features

**Public portal (raver / artist)**
- **Discover:** the club identity, upcoming raves and news.
- **Join a party:** browse open events and register for a ticket.
- **Book an artist:** send a booking request to a DJ or artist.
- **Become an artist:** apply for an artist profile, which staff then approve or reject.
- **Privacy & account:** consent, personal data export and update, and account deletion requests.

**Back-office (staff / manager / admin)**
- **Events:** CRUD, calendar view, equipment needs per event and capacity tracking.
- **Artists:** profiles, pricing, booking requests and artist applications.
- **Equipment:** inventory with availability by date.
- **Bookings and tickets:** status workflows.
- **Dashboard:** KPIs and charts (Chart.js).
- **Users, roles and activity log.**

**Roles:** `USER` (raver), `ARTIST`, `STAFF`, `MANAGER`, `ADMIN`. Access is enforced on both the API (Spring Security) and the routes (React).

## Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 18, Vite 5, React Router 6, Axios, React Hook Form, Chart.js |
| Backend  | Spring Boot 3.3, Java 17, Spring Security, JWT (jjwt), Bean Validation, Lombok |
| Database | MongoDB (Atlas or local) with Spring Data MongoDB |
| Design   | UML (PlantUML): use cases, sequences, classes, data model |

![Architecture](docs/diagrams/fig-architecture.png)

## Project structure

```
backend/    Spring Boot API (one package per feature: controller, dto, entity, repository, service)
frontend/   React + Vite single-page app
docs/       Report (PDF), UML diagrams, screenshots, logos
scripts/    PowerShell helpers to load .env and start each part
```

## Getting started

**Prerequisites:** Java 17, Node.js 18+, and a MongoDB instance (MongoDB Atlas or local `mongodb://localhost:27017`). Maven is not needed, because the backend ships with the Maven wrapper.

1. **Configure.** Copy the example env file and fill in the values:
   ```bash
   cp .env.example .env
   ```
   Set `MONGODB_URI`, `JWT_SECRET` (at least 32 characters) and `ADMIN_PASSWORD`. Set `SEED_DEMO_DATA=true` to load a demo dataset on the first run.

2. **Run the backend** (on http://localhost:8080):
   ```powershell
   ./scripts/start-backend.ps1
   ```
   Or manually, with the variables from `.env` exported:
   ```bash
   cd backend && ./mvnw spring-boot:run
   ```

3. **Run the frontend** (on http://localhost:5173, with `/api` proxied to the backend):
   ```powershell
   ./scripts/start-frontend.ps1
   ```
   Or manually:
   ```bash
   cd frontend && npm install && npm run dev
   ```

4. **Log in** with the admin account you set in `.env`. The optional manager and staff demo accounts are configured there too.

**Production build:** `cd backend && ./mvnw -DskipTests package` and `cd frontend && npm run build`.

## Screenshots

| Home | Join a party | Book an artist |
|------|--------------|----------------|
| ![](docs/screenshots/home.png) | ![](docs/screenshots/join-party.png) | ![](docs/screenshots/book-artist.png) |

| Events | Calendar | Equipment |
|--------|----------|-----------|
| ![](docs/screenshots/events.png) | ![](docs/screenshots/calendar.png) | ![](docs/screenshots/equipment.png) |

You can find more in [`docs/screenshots`](docs/screenshots).

## Documentation

- [Internship report (French, PDF)](docs/Rapport_RaveOS_AGGNI_OMAR.pdf)
- UML diagrams: [`docs/diagrams`](docs/diagrams)

## Limitations and next steps

Online payment, QR-code check-in, automatic emails and automated tests were out of scope for the internship. They are the planned next steps, and none of them requires changing the architecture.

## Author

**Omar Aggni**, 4th-year Computer Science and Networks Engineering student at EMSI.
Internship supervisor: M. Hamza Baycha, Rave Club Morocco.
