# MediFlow

A doctor appointment booking system with a **live queue and estimated waiting times**.

Patients find a doctor, book a slot, check in at the clinic and follow their place in the queue. Doctors see today's appointments and run each consultation, from check-in to completion.

> **About the estimates:** waiting times are estimates based on slot times and each doctor's average consultation length. They are not guarantees, and they refer to the wait *at the clinic*, not travel time.

## Features

**Patients**
- Register and log in
- Search doctors by specialty
- Book an available slot (double booking is prevented)
- Check in, cancel, and view "My Appointments" (newest first)
- Live queue page with position and estimated wait, refreshed automatically every 15 seconds

**Doctors**
- Dashboard of today's appointments, refreshed automatically
- Appointment details with a status timeline
- Start and complete a consultation
- Mark a patient as a no-show (allowed only after the slot start plus a grace period)

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express 5 |
| Database | PostgreSQL with Prisma 6 |
| Auth | JWT, bcryptjs, role-based access (`PATIENT`, `DOCTOR`) |
| Frontend | React 19, Vite, React Router, Tailwind CSS 4 |

## How the queue works

Appointment status flows through:

```
BOOKED → CHECKED_IN → IN_CONSULTATION → DONE
   ├──→ CANCELLED
   └──→ NO_SHOW
```

- **Booking** claims the slot with one atomic conditional update, so two patients cannot book the same slot.
- **Starting a consultation** takes a PostgreSQL advisory lock per doctor, so a doctor can have only one active consultation.
- **Wait estimate** is computed from the current state on every request: the time left in the active consultation (the doctor's average length minus time elapsed, with a small floor if it overruns), then each waiting patient is placed after the previous one, never earlier than their own slot time. Patients who check in after their slot time rejoin behind those already waiting.
- Stale bookings from earlier days are ignored, so they do not inflate today's estimates.

## Project structure

```
MEDIFLOW/
├── prisma/                 # schema and migrations
├── src/
│   ├── app.js, server.js   # Express app and entry point
│   ├── controllers/        # appointments, doctors, login, registration
│   ├── routes/
│   ├── middleware/         # auth, role check, error handling
│   ├── seed-doctors.js     # demo doctors
│   └── seed-slots.js       # demo slots
└── frontend/               # React + Vite app
    └── src/pages/          # Landing, Login, Register, Doctors, Slots,
                            # MyAppointments, QueueTracking, Doctor*
```

## Getting started

**Requirements:** Node.js 18+ and a PostgreSQL database.

### 1. Backend

```bash
npm install
cp .env.example .env        # then edit the values
npx prisma generate
npx prisma migrate deploy   # or: npx prisma migrate dev
SEED_PASSWORD=choose_a_password npm run seed:doctors
npm run seed:slots
npm run dev                 # http://localhost:3000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

### Environment variables

**Backend (`.env`)**

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random string used to sign tokens |
| `PORT` | Server port (default `3000`) |
| `SEED_PASSWORD` | Password for the seeded demo doctors (required when `NODE_ENV=production`) |
| `NO_SHOW_GRACE_MINS` | Minutes after slot start before a no-show can be recorded (default `10`, `0` disables) |

**Frontend (`frontend/.env`)**

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend base URL, **ending in `/api`**, e.g. `http://localhost:3000/api`. It is baked in at build time. |

### Demo accounts

After seeding, doctors log in with an email like `asha.doctor@test.com` (every seeded doctor uses the `<firstname>.doctor@test.com` pattern) and the password you set in `SEED_PASSWORD`. Patients register through the app.

Slots are seeded for today (a few near-term ones) and the next two days. Re-run `npm run seed:slots` to refresh them before a demo.

## API overview

All routes are under `/api`. Routes marked 🔒 need an `Authorization: Bearer <token>` header.

| Method | Route | Role | Purpose |
|---|---|---|---|
| POST | `/register` | public | Register a patient |
| POST | `/login` | public | Log in, returns a JWT |
| GET | `/doctors` | public | List doctors (`?specialty=`, paging, sorting) |
| GET | `/doctors/:doctorId/slots` | public | A doctor's available slots |
| GET | `/doctors/:doctorId/queue` | public | Live queue and wait estimates |
| POST | `/appointments` 🔒 | patient | Book a slot |
| GET | `/appointments/mine` 🔒 | patient | List my appointments |
| PATCH | `/appointments/:id/check-in` 🔒 | patient | Check in |
| PATCH | `/appointments/:id/cancel` 🔒 | patient | Cancel |
| GET | `/appointments/doctor/today` 🔒 | doctor | Today's appointments |
| GET | `/appointments/doctor/:id` 🔒 | doctor | Appointment details |
| PATCH | `/appointments/:id/start` 🔒 | doctor | Start consultation |
| PATCH | `/appointments/:id/complete` 🔒 | doctor | Complete consultation |
| PATCH | `/appointments/:id/no-show` 🔒 | doctor | Mark no-show |

A `GET /health` route checks the database connection.

## Deployment

- **Backend** (e.g. Render): build `npm install && npm run build`, release `npm run migrate:deploy`, start `npm start`. Set `DATABASE_URL`, `JWT_SECRET` and `SEED_PASSWORD`. Use the direct (non-pooled) database URL for migrations.
- **Frontend** (e.g. Vercel or Netlify): root directory `frontend`, build `npm run build`, output `dist`. Set `VITE_API_URL` before building. `vercel.json` and `public/_redirects` already provide the single-page-app fallback.

## Known limitations

- Slots of cancelled or no-show appointments are not released, so they cannot be rebooked.
- Wait estimates use a fixed average per doctor, not learned from history.
- No admin interface, notifications, or automated tests yet.

## Roadmap

- Learn each doctor's average consultation time from completed appointments
- Release slots on cancellation
- Email or SMS alerts when a patient is next in line
- Admin analytics (daily volume, average wait, no-show rate)
- Automated tests for booking races and queue estimates

## Author

Built by [Aditya Raj](https://github.com/syneadityaa).