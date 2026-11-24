 # MediFlow — Smart Doctor Appointment & Queue Management System

A full-stack healthcare appointment platform that helps patients book doctor appointments, check in at clinics, and track their live queue position with estimated waiting times.

**Live Demo:** [MediFlow](https://mediflow-delta-seven.vercel.app)  
**Backend API:** [MediFlow Backend](https://mediflow-backend-pue4.onrender.com)  
**Health Check:** [API Health](https://mediflow-backend-pue4.onrender.com/health)

---

## Overview

MediFlow simplifies the doctor appointment experience by combining appointment booking with real-time queue tracking.

Patients can find doctors, book available slots, check in at the clinic, and monitor their queue position. Doctors can manage their daily appointments and control consultation progress through a dedicated dashboard.

**Important:** Waiting times are estimates based on appointment slot times and each doctor's average consultation duration. They are not guaranteed and represent waiting time at the clinic, not travel time.

## Features

### Patient Features
- Patient registration and secure login.
- Search doctors by specialty.
- View available appointment slots.
- Book appointments with double-booking prevention.
- Check in or cancel appointments.
- View appointment history.
- Track live queue position and estimated waiting time.
- Automatic queue refresh every 15 seconds.

### Doctor Features
- Dedicated doctor dashboard.
- View today's appointments.
- Access appointment details and status timelines.
- Start and complete consultations.
- Mark patients as no-show after the configured grace period.
- Automatic dashboard refresh.

### Queue Management
- Dynamic queue position calculation.
- Estimated waiting time based on consultation duration.
- PostgreSQL advisory locks to prevent multiple active consultations for the same doctor.
- Automatic handling of stale bookings.
- Patients checking in late join behind patients already waiting.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router |
| Styling | Tailwind CSS 4 |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL |
| ORM | Prisma 6 |
| Authentication | JWT, bcryptjs |
| Authorization | Role-Based Access Control |
| Deployment | Vercel, Render |
| Database Hosting | Neon PostgreSQL |

## How the Queue System Works

### Appointment Lifecycle

Appointments follow this status flow:

```text
BOOKED → CHECKED_IN → IN_CONSULTATION → DONE
   ├──→ CANCELLED
   └──→ NO_SHOW
```

### Queue Optimization Logic

MediFlow calculates waiting times dynamically using the current appointment and consultation states.

1. **Atomic Booking:** An atomic conditional database update prevents two patients from booking the same slot.
2. **Consultation Locking:** PostgreSQL advisory transaction locks ensure that a doctor handles only one active consultation at a time.
3. **Dynamic Wait Estimation:** The system calculates the remaining duration of an active consultation and estimates waiting times for patients in the queue.
4. **Slot-Time Awareness:** Patients are not assigned an estimated start earlier than their scheduled slot time.
5. **Late Check-ins:** Patients checking in after their scheduled time are placed behind patients already waiting.
6. **Stale Booking Handling:** Bookings from previous days are excluded from today's queue estimates.

Waiting-time estimates use each doctor's average consultation duration, with a small minimum allowance when an active consultation overruns.

## Project Structure

```text
MEDIFLOW/
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── src/
│   ├── app.js
│   ├── server.js
│   │
│   ├── config/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   │
│   ├── seed-doctors.js
│   └── seed-slots.js
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── public/
│   └── ...
│
├── .env.example
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18 or later.
- PostgreSQL database.
- npm.

### 1. Clone the Repository

```bash
git clone https://github.com/syneadityaa/MEDIFLOW.git
cd MEDIFLOW-AI
```

### 2. Backend Setup

Install dependencies:

```bash
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Configure the required environment variables in `.env`.

Generate Prisma Client:

```bash
npx prisma generate
```

Apply database migrations:

```bash
npx prisma migrate deploy
```

Seed demo doctors:

```bash
SEED_PASSWORD=choose_a_password npm run seed:doctors
```

Seed appointment slots:

```bash
npm run seed:slots
```

Start the backend:

```bash
npm run dev
```

Backend runs at:

```text
http://localhost:3000
```

### 3. Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

Configure the API URL:

```env
VITE_API_URL=http://localhost:3000/api
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at:

```text
http://localhost:5173
```

## Environment Variables

### Backend

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string, typically pooled |
| `DIRECT_URL` | Direct PostgreSQL connection string for migrations |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `PORT` | Backend server port (default: 3000) |
| `SEED_PASSWORD` | Password assigned to seeded demo doctors; required in production |
| `NO_SHOW_GRACE_MINS` | Grace period before marking a patient as no-show (default: 10; 0 disables the delay) |

### Frontend

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL ending in `/api` |

Example:

```env
VITE_API_URL=https://your-backend-url.onrender.com/api
```

**Note:** Vite environment variables are embedded during the frontend build process. Configure them before deployment.

Never commit `.env` files or expose production credentials.

## Demo Accounts

Demo doctors are created through the database seeding process.

Doctor email addresses follow this pattern:

```text
firstname.doctor@test.com
```

For example:

```text
asha.doctor@test.com
```

All seeded doctors use the password configured through `SEED_PASSWORD`.

Patients can create their own accounts through the registration page.

Appointment slots are generated for the current day and the following two days. Re-run the slot seeding command before a demonstration to refresh upcoming slots.

## API Documentation

All API routes are prefixed with `/api`.

Routes marked with 🔒 require a valid JWT token in the Authorization header:

```http
Authorization: Bearer <token>
```

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/register` | Public | Register a patient |
| POST | `/login` | Public | Authenticate a user |
| GET | `/doctors` | Public | List and search doctors |
| GET | `/doctors/:doctorId/slots` | Public | Get available slots |
| GET | `/doctors/:doctorId/queue` | Public | Get live queue and wait estimates |
| POST | `/appointments` | 🔒 Patient | Book an appointment |
| GET | `/appointments/mine` | 🔒 Patient | Get personal appointments |
| PATCH | `/appointments/:id/check-in` | 🔒 Patient | Check in |
| PATCH | `/appointments/:id/cancel` | 🔒 Patient | Cancel an appointment |
| GET | `/appointments/doctor/today` | 🔒 Doctor | View today's appointments |
| GET | `/appointments/doctor/:id` | 🔒 Doctor | Get appointment details |
| PATCH | `/appointments/:id/start` | 🔒 Doctor | Start consultation |
| PATCH | `/appointments/:id/complete` | 🔒 Doctor | Complete consultation |
| PATCH | `/appointments/:id/no-show` | 🔒 Doctor | Mark patient as no-show |

### Health Check

```http
GET /health
```

Checks backend availability and database connectivity.

## Deployment

MediFlow is deployed using:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Neon PostgreSQL |

### Backend Deployment

Build command:

```bash
npm install && npm run build
```

Migration command:

```bash
npm run migrate:deploy
```

Start command:

```bash
npm start
```

Configure the required production environment variables in Render.

Use the direct database connection for migrations where required.

### Frontend Deployment

Configure Vercel with:

| Setting | Value |
|---|---|
| Root Directory | `frontend` |
| Framework | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Set `VITE_API_URL` to the deployed backend API URL before building.

The project includes SPA fallback configuration for client-side routing.

## Known Limitations

- Cancelled and no-show appointments do not release their slots for rebooking.
- Waiting-time estimates use a fixed average consultation duration per doctor rather than historical learning.
- No dedicated admin dashboard currently.
- Email and SMS notifications are not implemented.
- Automated test coverage is not yet available.

## Future Improvements

- Dynamically learn consultation durations from completed appointments.
- Release appointment slots when bookings are cancelled.
- Email and SMS notifications when patients are approaching their turn.
- Admin dashboard with appointment analytics and queue statistics.
- Automated tests for concurrent bookings and queue calculations.

## Author

**Aditya Raj**

B.Tech Computer Science & Engineering (AI & ML)

GitHub: [@syneadityaa](https://github.com/syneadityaa)

---

*Built as a full-stack healthcare technology project focused on improving appointment management and reducing uncertainty around clinic waiting times.*