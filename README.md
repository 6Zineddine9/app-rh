# RH App

Internal HR web application for managing departments, positions and employees.

- `backend/`: NestJS + Prisma + MongoDB Atlas API (port 3000)
- `frontend/`: Angular application (port 4200)

## Prerequisites

- Git
- Node.js and npm (use the same major version as the rest of the team, check with `node -v`)
- A MongoDB Atlas database and its connection string (ask the project owner)
- Your IP address allowed in Atlas under Network Access

On Windows PowerShell, if npm is blocked ("running scripts is disabled"), run once:

    Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned

## Run the backend

    cd backend
    npm install
    Copy-Item .env.example .env
    # edit .env and set DATABASE_URL (database name before the "?")
    npx prisma generate
    npx prisma db push      # only the first time on a new, empty database
    npm run start:dev

The API answers on http://localhost:3000.

## Run the frontend (second terminal)

    cd frontend
    npm install
    npm start

Open http://localhost:4200.

## Troubleshooting

- `Authentication failed`: wrong password, or special characters not URL-encoded in DATABASE_URL.
- `Server selection timeout`: your IP is not allowed in Atlas Network Access.
- npm warns that install scripts were blocked (Prisma, esbuild): run `npm install-scripts ls`, approve the listed packages with `npm install-scripts approve <package>`, then `npm rebuild`.
- `EADDRINUSE`: port 3000 or 4200 is already used by another running server.
