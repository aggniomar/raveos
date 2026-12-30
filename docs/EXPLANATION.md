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
