 <div align="center">

# 🩺 MediFlow

### Book a doctor. Know your wait. Skip the guesswork.

A full-stack clinic appointment platform with a **live queue, estimated waiting times, and an integrated AI assistant**, so patients can manage appointments and get answers about the platform without the guesswork.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_App-0f766e?style=for-the-badge&logo=vercel&logoColor=white)](https://mediflow-delta-seven.vercel.app)
[![API Health](https://img.shields.io/badge/API-Health_Check-1d4ed8?style=for-the-badge&logo=render&logoColor=white)](https://mediflow-backend-pue4.onrender.com/health)

![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-646cff?style=flat-square&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=flat-square&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_6-2d3748?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169e1?style=flat-square&logo=postgresql&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)
![FAISS](https://img.shields.io/badge/FAISS-Vector_Search-0467DF?style=flat-square)
![Vitest](https://img.shields.io/badge/Tested_with-Vitest-6e9f18?style=flat-square&logo=vitest&logoColor=white)

</div>

> **Heads up for the first visit:** the backend runs on a free Render plan that sleeps when idle. The first request can take 30 to 60 seconds to wake up. After that it is fast.

---

## ✨ At a glance

| | |
|---|---|
| 🧑‍⚕️ **Two roles** | Patients book and track. Doctors run the day. |
| ⏱️ **Live queue** | Position and estimated wait, refreshed automatically every 15 seconds. |
| 🤖 **AI assistant** | An integrated RAG chatbot answers MediFlow-related questions using project documentation. |
| 📚 **Grounded responses** | Gemini embeddings and FAISS retrieve relevant information before generating answers. |
| 🔒 **No double booking** | Slots are claimed with an atomic database update, so two patients cannot take the same one. |
| 🧵 **Safe consultations** | A per-doctor database lock guarantees only one active consultation at a time. |
| ✅ **Tested** | 40+ automated API tests with Vitest and Supertest. |
| 🚀 **Deployed** | React on Vercel, Express and FastAPI on Render, PostgreSQL on Neon. |

<!--
SCREENSHOTS: add 3-4 images to a docs/ folder, then uncomment this block.

<div align="center">
  <img src="docs/landing.png" width="48%" alt="Landing page" />
  <img src="docs/queue.png" width="48%" alt="Live queue tracking" />
  <img src="docs/doctor-dashboard.png" width="48%" alt="Doctor dashboard" />
  <img src="docs/appointments.png" width="48%" alt="My appointments" />
  <img src="docs/ai-chatbot.png" width="48%" alt="AI chatbot" />
</div>
-->

---

## 🎯 The problem

Booking a doctor is easy. The uncertain part is what happens after you arrive: nobody tells you how many people are ahead or how long you will wait.

MediFlow connects **booking** and **waiting**. Patients see where they stand in the queue and a realistic estimate. Doctors get one place to check patients in, start consultations and close them out.

It also includes an AI assistant that helps users understand MediFlow's features and workflows through information retrieved from project documentation.

> **Honest by design:** wait times are *estimates* based on slot times and each doctor's average consultation length. They are not guarantees, and they describe the wait **at the clinic**, not travel time.

---

## 🧭 What you can do

### 👤 Patients

- Register and log in securely
- Search doctors by specialty and browse available slots
- Book, check in, or cancel an appointment
- See appointment history, newest first
- Follow the **live queue** with position and estimated wait
- Ask the integrated AI assistant questions about MediFlow

### 🩺 Doctors

- A dashboard of today's appointments that refreshes itself
- A detailed view of each appointment with a status timeline
- Start and complete consultations
- Mark a **no-show**, allowed only after the slot start plus a configurable grace period

---

## 🤖 AI assistant — RAG integration

MediFlow includes an AI-powered assistant built using **Retrieval-Augmented Generation (RAG)**. It helps users understand the platform by retrieving relevant information from MediFlow documentation before generating answers.

### What it can do

- Answer questions about MediFlow features and workflows
- Explain appointment booking, check-in and queue management
- Retrieve relevant information from the project knowledge base
- Provide source references for retrieved information
- Generate workflow flowcharts when appropriate
- Handle general conversational prompts

### How it works

1. A patient sends a question through the chatbot in the MediFlow dashboard.
2. The React frontend sends the request to the Express backend.
3. The Express backend authenticates the patient and forwards the request to the FastAPI RAG service.
4. The RAG service converts the question into an embedding using Google's Gemini embedding model.
5. FAISS searches the vector index for relevant documentation.
6. Retrieved context is passed to Gemini to generate a grounded response.
7. The answer and available source references are returned to the frontend through the backend.

### AI technology

| Component | Technology |
|---|---|
| AI service | Python, FastAPI |
| Embeddings | Google Gemini Embedding API |
| Vector search | FAISS |
| Response generation | Google Gemini API |
| Backend integration | Node.js, Express |
| Frontend integration | React |

### AI safety

The assistant is designed specifically for MediFlow-related information. It does not provide medical diagnosis, treatment recommendations or medication advice.

Responses depend on the available project documentation. If the knowledge base does not contain enough information, the assistant is designed to communicate that limitation.

**Separate RAG project:** [MediFlow RAG Assistant](https://github.com/syneadityaa/MediFlow-RAG-Assistant)

---

## 🧠 Engineering highlights

The interesting part of this project is not the screens but the problems underneath them.

| Problem | How MediFlow solves it |
|---|---|
| Two patients click the same slot at the same moment | The booking claims the slot with one conditional `updateMany` (`isBooked: false` → `true`). Only one request can win, the other gets a `409`. |
| A doctor starting two consultations at once | `pg_advisory_xact_lock` is taken per doctor inside a transaction, so starts are serialized. |
| A cancel racing a check-in | Check-in is a conditional update on `status = BOOKED`. If the status changed, it returns `409` instead of overwriting. |
| Wait times that are wrong or absurd | Estimates are computed from the current state on every call, not stored. An overrunning consultation assumes a small remaining time instead of zero, and stale bookings from earlier days are ignored. |
| Late arrivals unfairly jumping the queue | Patients who check in after their slot time rejoin behind those already waiting. |
| Unauthorized actions | JWT authentication plus role-based middleware. A patient cannot call doctor routes, and a doctor can only act on their own appointments. |
| AI responses without relevant context | RAG retrieves relevant documentation using Gemini embeddings and FAISS before generating an answer. |
| Unauthorized AI service requests | The Express backend authenticates patients and uses a shared service token for communication with the FastAPI service. |

### Appointment lifecycle

```mermaid
stateDiagram-v2
    [*] --> BOOKED
    BOOKED --> CHECKED_IN: patient checks in
    BOOKED --> CANCELLED: patient cancels
    BOOKED --> NO_SHOW: doctor, after grace period
    CHECKED_IN --> IN_CONSULTATION: doctor starts
    CHECKED_IN --> NO_SHOW: doctor, after grace period
    IN_CONSULTATION --> DONE: doctor completes
```

### How the wait estimate works

1. Take the **time left in the active consultation**: the doctor's average length minus time already elapsed (with a small floor if it runs over).
2. Line up the waiting patients in order (slot time, with late check-ins behind).
3. Each patient's estimated start is the **later of** the previous patient's finish and their own slot time.
4. The wait is that start time minus now. It is recalculated on every request, so it always reflects the current state.

---

## 🏗️ Architecture

### Full-stack application and AI integration

```mermaid
flowchart TD
    A[React + Vite Frontend<br/>Vercel]
    B[Express 5 Backend<br/>Render]
    C[(PostgreSQL<br/>Neon)]
    D[FastAPI RAG Service<br/>Render]
    E[Gemini Embedding API]
    F[FAISS Vector Index]
    G[Gemini LLM API]

    A -->|REST API + JWT| B
    B -->|Prisma ORM| C

    B -->|Authenticated AI Request| D
    D --> E
    E --> F
    F -->|Retrieved Context| G
    G -->|Grounded Response| D
    D -->|Answer + Sources| B
    B --> A
```

### Main project structure

```text
MEDIFLOW/
├── prisma/            # schema and migrations
├── src/
│   ├── app.js         # Express app
│   ├── controllers/   # appointments, doctors, login, registration
│   ├── routes/        # API routes, including AI chat
│   ├── middleware/    # auth, role check, error handling
│   ├── seed-doctors.js
│   └── seed-slots.js
├── test/              # Vitest + Supertest API tests
└── frontend/
    └── src/
        ├── components/ # AI chatbot and shared components
        └── pages/      # application pages
```

The AI service is maintained separately in the [MediFlow RAG Assistant repository](https://github.com/syneadityaa/MediFlow-RAG-Assistant).

---

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS 4 |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL (Neon), Prisma 6 |
| Authentication | JWT, bcryptjs, role-based access control |
| AI service | Python, FastAPI |
| AI / LLM | Google Gemini API |
| Embeddings | Gemini Embedding API |
| Vector search | FAISS |
| Testing | Vitest, Supertest |
| Deployment | Vercel (frontend), Render (backend and AI service) |

---

## 🚀 Run it locally

**You need:** Node.js 18+, npm, and a PostgreSQL database.

```bash
# 1. Clone
git clone https://github.com/syneadityaa/MEDIFLOW.git
cd MEDIFLOW

# 2. Backend
npm install
cp .env.example .env            # fill in the values (see below)
npx prisma generate
npx prisma migrate deploy
SEED_PASSWORD=choose_a_password npm run seed:doctors
npm run seed:slots
npm run dev                     # http://localhost:3000

# 3. Frontend (new terminal)
cd frontend
npm install
cp .env.example .env            # VITE_API_URL=http://localhost:3000/api
npm run dev                     # http://localhost:5173
```

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | backend | PostgreSQL connection string (pooled is fine) |
| `DIRECT_URL` | backend | Direct connection string, used for migrations. Use the same value as `DATABASE_URL` if you only have one. |
| `JWT_SECRET` | backend | Long random string used to sign tokens |
| `PORT` | backend | Server port, default `3000` |
| `SEED_PASSWORD` | backend | Password for seeded demo doctors. Required in production. |
| `NO_SHOW_GRACE_MINS` | backend | Minutes after slot start before a no-show is allowed. Default `10`, `0` disables it. |
| `VITE_API_URL` | frontend | Backend URL **ending in `/api`**. It is baked in at build time. |
| `RAG_SERVICE_URL` | backend | URL of the FastAPI RAG service |
| `RAG_SERVICE_TOKEN` | backend and AI service | Shared secret used to authenticate backend-to-AI-service requests |

**Important:** Keep API keys, JWT secrets and service tokens private. Never commit `.env` files or secret values to GitHub.

### Try it as a doctor

After seeding, doctors log in with `firstname.doctor@test.com` (for example `asha.doctor@test.com`) and the password you set in `SEED_PASSWORD`. Patients register through the app. Re-run `npm run seed:slots` to refresh slots before a demo.

---

## 🧪 Tests

The API has an automated suite covering authentication, doctor listing, booking, check-in, cancellation, and doctor actions, plus the queue endpoint.

```bash
# needs a seeded test database and a .env.test file
npm test
```

`.env.test` is git-ignored. It should contain `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` and `SEED_PASSWORD` for a **separate test database**, seeded with `seed:doctors` and `seed:slots`. Do not point it at production data.

---

## 📡 API reference

All routes live under `/api`. 🔒 means a `Bearer` token is required.

| Method | Route | Role | Purpose |
|---|---|---|---|
| POST | `/register` | public | Register a patient |
| POST | `/login` | public | Log in, returns a JWT |
| GET | `/doctors` | public | List doctors (`?specialty=`, paging, sorting) |
| GET | `/doctors/:doctorId/slots` | public | Available slots |
| GET | `/doctors/:doctorId/queue` | public | Live queue and wait estimates |
| POST | `/appointments` 🔒 | patient | Book a slot |
| GET | `/appointments/mine` 🔒 | patient | My appointments |
| PATCH | `/appointments/:id/check-in` 🔒 | patient | Check in |
| PATCH | `/appointments/:id/cancel` 🔒 | patient | Cancel |
| GET | `/appointments/doctor/today` 🔒 | doctor | Today's appointments |
| GET | `/appointments/doctor/:id` 🔒 | doctor | Appointment details |
| PATCH | `/appointments/:id/start` 🔒 | doctor | Start consultation |
| PATCH | `/appointments/:id/complete` 🔒 | doctor | Complete consultation |
| PATCH | `/appointments/:id/no-show` 🔒 | doctor | Mark no-show |
| POST | `/ai/chat` 🔒 | patient | Ask the integrated MediFlow AI assistant |

`GET /health` checks the main backend database connection.

The FastAPI RAG service also provides internal health, document and chat endpoints. It is intended to communicate with the main backend rather than be used directly by patients.

---

## ☁️ Deployment

**Frontend (Vercel):**
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL`

**Main Backend (Render):**
- Build command: `npm install && npm run build`
- Release command: `npm run migrate:deploy`
- Start command: `npm start`
- Required environment variables include database credentials, JWT configuration and RAG service connection details.

**RAG API (Render):**
- Python FastAPI service.
- Start command: `uvicorn api:app --host 0.0.0.0 --port $PORT`
- Uses Gemini API credentials and a shared service authentication token.
- Provides document retrieval and AI chat functionality to the main MediFlow backend.

The AI service is maintained in the [MediFlow RAG Assistant repository](https://github.com/syneadityaa/MediFlow-RAG-Assistant).

---

## ⚠️ Known limitations

I would rather list these than hide them:

- Slots of cancelled or no-show appointments are not released, so they cannot be rebooked.
- Estimates use a fixed average consultation time per doctor and do not yet learn from history.
- There is no admin dashboard and no email or SMS notifications.
- AI responses depend on the information available in the MediFlow documentation and may not cover every possible question.
- The AI assistant is limited to MediFlow-related information and is not intended for medical advice.
- The RAG service depends on external Gemini API availability.

## 🛣️ Roadmap

- [ ] Learn each doctor's real average consultation time from completed appointments
- [ ] Release slots on cancellation
- [ ] Email or SMS alert when a patient is next in line
- [ ] Admin analytics: daily volume, average wait, no-show rate
- [ ] Concurrency and queue-calculation tests
- [ ] Expand the AI knowledge base and improve retrieval quality

---

## 👨‍💻 About the author

**Aditya Raj** · B.Tech Computer Science & Engineering (AI & ML)

I built MediFlow end to end: product design, database schema, REST API, React interface, AI integration, tests and deployment. I am looking for a software engineering role where I can keep building products like this.

[![GitHub](https://img.shields.io/badge/GitHub-syneadityaa-181717?style=for-the-badge&logo=github)](https://github.com/syneadityaa)

<div align="center">

*If you found this useful or interesting, a ⭐ on the repo is appreciated.*

</div>
