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
