# RH App

Internal HR web application for managing departments, positions and employees.

- `backend/`: NestJS + Prisma + MongoDB Atlas API
- `frontend/`: Angular application

## Run locally

Backend:

    cd backend
    npm install
    npx prisma generate
    copy .env.example .env   (then set DATABASE_URL)
    npm run start:dev

Frontend:

    cd frontend
    npm install
    ng serve
