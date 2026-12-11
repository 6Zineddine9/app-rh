# RH App

Internal HR web application for managing departments, positions and employees.
Access is limited to the HR team, who log in with an account created by a seed script.

- `backend/`: NestJS + Prisma + MongoDB Atlas API (port 3000)
- `frontend/`: Angular application (port 4200)

## Prerequisites

- Git
- Node.js and npm (same major version as the rest of the team, check with `node -v`)
- A MongoDB Atlas database and its connection string (ask the project owner)
- Your IP address allowed in Atlas under Network Access

On Windows PowerShell, if npm is blocked ("running scripts is disabled"), run once:

    Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned

## Run the backend

    cd backend
    npm install
    Copy-Item .env.example .env

Edit `.env` and set:

- `DATABASE_URL`: the Atlas connection string (database name before the `?`)
- `JWT_SECRET`: a long random string. Generate one with:

      node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

- `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 10 characters): the HR account to create
- `ADMIN_NAME`: the display name of that account

Then:

    npx prisma generate
    npx prisma db push        # only the first time on a new, empty database
    npm run seed:admin        # creates the HR account (use -- --reset to change its password)
    npm run start:dev

The API answers on http://localhost:3000. Every route except `POST /auth/login` requires a token.

## Run the frontend (second terminal)

    cd frontend
    npm install
    npm start

Open http://localhost:4200 and sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

## Test the API

With the backend running:

    cd backend
    .\scripts\test-api.ps1

It logs in, runs about 50 checks on the three resources and cleans up after itself.

## Troubleshooting

- `Authentication failed`: wrong password, or special characters not URL-encoded in `DATABASE_URL`.
- `Server selection timeout`: your IP is not allowed in Atlas Network Access.
- `JWT_SECRET est absent du fichier .env`: add `JWT_SECRET` to `backend/.env`.
- Login returns "E-mail ou mot de passe incorrect": run `npm run seed:admin -- --reset` so the account matches `.env`.
- npm warns that install scripts were blocked (Prisma, esbuild): run `npm install-scripts ls`, approve the listed packages with `npm install-scripts approve <package>`, then `npm rebuild`.
- `EADDRINUSE`: port 3000 or 4200 is already used by another running server.
