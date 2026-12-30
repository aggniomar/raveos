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
