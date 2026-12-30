# Replace the exposed secrets

For Omar only. The database password, the JWT secret and the account passwords were copied into zip files, so treat them as known to others. Never paste a new value in a chat, in Git or in a screenshot.

## Now: database password (about 5 minutes)

1. Open https://cloud.mongodb.com and sign in.
2. Open **Database Access** (under Security), then **Edit** on the RaveOS user.
3. **Edit Password**, then **Autogenerate Secure Password**, then copy it.
4. Press **Update User**. The old password stops working within about a minute.
5. In `Stage\.env`, replace only the password inside `MONGODB_URI` (between `:` and `@`).
6. In **Network Access**, remove any address you do not recognise.

## Now: JWT secret (1 minute)

1. Run this in PowerShell. It puts a new secret in your clipboard without showing it:

   ```powershell
   $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b) | Set-Clipboard
   ```

2. In `Stage\.env`, paste it after `JWT_SECRET=`. Everyone is signed out, which is what we want.

## After step 1.10: admin password

Changing `ADMIN_PASSWORD` in `.env` does **not** change an account that already exists. It must be changed inside the application, on the **Users** page.

Since step 1.10, starting the application no longer writes demo data. Do this once the live database is cleaned. With the database password replaced and the site not online, nobody can use the old admin password in the meantime.

## Clean the old copies

`D:\S-complet.zip` and `D:\thiis.zip` contain the old `.env`. Delete them when you no longer need them, and do not send them to anyone.

## Checked when

- [x] Database password replaced (30 December 2026)
- [x] JWT secret replaced (30 December 2026)
- [x] Admin password replaced (30 December 2026, the new one is in `.env`)
