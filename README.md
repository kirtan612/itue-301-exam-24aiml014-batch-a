# MediSlot — Clinic Appointment Booking System (ITUE301 Phase 1 & Phase 2)

## 1. Project Overview

**MediSlot** is a full-stack MERN (MongoDB, Express.js, React, Node.js) clinic appointment management system built for the **ITUE301 Set B Open-Book Practical Examination**. It supports role-based clinical workflows for **Patients**, **Doctors**, and **Admins**, complete with server-side slot conflict detection, dynamic fee calculation, route-based lazy loading, in-memory API caching (`node-cache`), and event-driven asynchronous SMS reminder simulation (`EventEmitter`).

## 2. Features

- **Role-Based Access Control (`patient`, `doctor`, `admin`)** using 1-hour JWTs and `bcryptjs` password hashing.
- **Patient Portal**:
  - Public registration (ignores client-supplied roles and enforces `patient`) and persistent login via `localStorage`.
  - Browse doctors with specialization, consultation fee, and availability status.
  - Book **in-person** or **video** appointments across 8 slots (`09:00` – `12:30`) with real-time fee calculation during render (video = 80% of fee, rounded to nearest rupee) and authoritative server-side fee calculation.
  - View personal appointments in `MyAppointmentsPage` with combined client-side filters (`Status` and `Visit Type`) and cancel `booked` appointments.
  - Duplicate slot prevention (`409 Conflict`) while allowing cancelled slots to be re-booked.
- **Doctor Panel (Code-Split via `React.lazy` & `Suspense`)**:
  - Dedicated bundle chunk loaded only when navigating to `/doctor`.
  - View assigned appointments, toggle doctor availability (`isAvailable`), and advance appointment statuses sequentially (`booked` → `checked-in` → `in-consultation` → `completed`).
- **Admin Dashboard**:
  - Clinic-wide appointment statistics, registered patients directory, and full doctor record management (create, edit fee/specialization, toggle availability).
- **Performance & Asynchronous Processing**:
  - `node-cache` (`doctors:all`, 60s TTL) on `GET /api/v1/doctors` with `X-Cache: MISS/HIT` headers and automatic invalidation on `PATCH /api/v1/doctors/:id` and `POST /api/v1/doctors`.
  - Non-blocking `EventEmitter` background reminder (`appointment-booked`) executing a simulated 2-second SMS reminder after sending HTTP `201`.

## 3. Technology Stack

- **Frontend**: React 18, Vite 6, React Router DOM v7, Context API, Axios, CSS
- **Backend**: Node.js, Express.js, Mongoose, MongoDB, `jsonwebtoken`, `bcryptjs`, `express-validator`, `node-cache`, `cors`, `dotenv`

## 4. Architecture

- **Frontend SPA (`frontend/`)**: Uses `AuthContext` for token/user persistence, a centralized Axios client configured via `VITE_API_URL` (auto-attaching `Authorization: Bearer <token>` and handling `401` session expiration), `ProtectedRoute` guards, and `React.lazy` + `Suspense` for `DoctorPanel`.
- **Backend REST API (`backend/`)**: Layered Express architecture (`routes` → `middleware` → `controllers` → `models`), structured validation (`validateAppointment` + `express-validator`), centralized `errorHandler`, `requestLogger`, `node-cache` layer for doctor reads, and an `EventEmitter` bus triggering `reminderListener`.

## 5. Frontend Folder Structure

```text
frontend/
├── src/
│   ├── components/
│   │   ├── AppointmentCard.jsx
│   │   ├── Loading.jsx
│   │   ├── NavBar.jsx
│   │   └── ProtectedRoute.jsx
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── pages/
│   │   ├── AdminDashboard.jsx
│   │   ├── BookAppointmentPage.jsx
│   │   ├── DoctorPanel.jsx
│   │   ├── LoginPage.jsx
│   │   ├── MyAppointmentsPage.jsx
│   │   └── RegisterPage.jsx
│   ├── services/
│   │   └── api.js
│   ├── styles/
│   │   └── global.css
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```

## 6. Backend Folder Structure

```text
backend/
├── config/
│   └── db.js
├── controllers/
│   ├── appointmentController.js
│   ├── authController.js
│   └── doctorController.js
├── events/
│   └── appointmentEvents.js
├── listeners/
│   └── reminderListener.js
├── middleware/
│   ├── authGuard.js
│   ├── authorize.js
│   ├── errorHandler.js
│   ├── requestLogger.js
│   └── validateAppointment.js
├── models/
│   ├── Appointment.js
│   ├── Doctor.js
│   └── User.js
├── routes/
│   ├── appointmentRoutes.js
│   ├── authRoutes.js
│   └── doctorRoutes.js
├── scripts/
│   └── seed.js
├── utils/
│   └── appointmentUtils.js
├── .env.example
├── package.json
└── server.js
```

## 7. MongoDB Setup

1. Ensure MongoDB Community Server is installed and running locally on `127.0.0.1:27017` (tested with MongoDB 8.3).
2. Database name used by default: `medislot`.
3. Collections created automatically via Mongoose schemas (`User`, `Doctor`, `Appointment`) with `timestamps: true` and compound indexes on `Appointment` (`{ doctorId: 1, date: 1, timeSlot: 1 }` and `{ patientId: 1, date: -1 }`).

## 8. Environment Variables

Root reference template: [.env.example](file:///e:/awdf/.env.example)

**Backend (`backend/.env`, template in `backend/.env.example`)**:

```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=your_super_secret_jwt_key
PORT=5000
CLIENT_URL=http://localhost:5173
```

**Frontend (`frontend/.env`, template in `frontend/.env.example`)**:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

> Never commit actual `.env` files containing real secrets.

## 9. Installation Commands

```powershell
cd backend
npm install

cd ..\frontend
npm install
```

## 10. Frontend Run Commands

```powershell
cd frontend
npm run dev
```

Production build:

```powershell
cd frontend
npm run build
```

Frontend serves at `http://localhost:5173`.

## 11. Backend Run Commands

Development (with `nodemon`):

```powershell
cd backend
npm run dev
```

Standard start:

```powershell
cd backend
npm start
```

Backend API serves at `http://localhost:5000/api/v1`.

## 12. Seed Instructions

Populate 4 doctors (including `Dr. Rajesh Kulkarni` with `isAvailable: false`) and controlled Doctor, Admin, and Demo Patient accounts:

```powershell
cd backend
npm run seed
```

`seed.js` is idempotent—running it multiple times will not create duplicate records.

| Role | Email | Password |
|---|---|---|
| **Doctor** | `doctor@medislot.com` | `Doctor@123` |
| **Admin** | `admin@medislot.com` | `Admin@123` |
| **Patient (Demo)** | `patient@medislot.com` | `Patient@123` |

## 13. API Endpoint Table

Base Path: `/api/v1`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register a patient account (`role` forced to `patient`) |
| `POST` | `/auth/login` | Public | Authenticate user and return 1-hour JWT |
| `GET` | `/auth/patients` | Admin | List registered patients (without passwords) |
| `GET` | `/doctors` | Public | List all doctors (cached with `node-cache`, `X-Cache` header) |
| `POST` | `/doctors` | Admin | Create a doctor record and invalidate `doctors:all` cache |
| `PATCH` | `/doctors/:id` | Doctor / Admin | Update availability/details and invalidate `doctors:all` cache |
| `POST` | `/appointments` | Patient | Validate, check conflicts, calculate fee, save, and emit reminder event |
| `GET` | `/appointments/my` | Patient | Retrieve logged-in patient's appointments sorted newest first |
| `GET` | `/appointments` | Doctor / Admin | Retrieve doctor-relevant or clinic-wide appointments + stats |
| `PATCH` | `/appointments/:id/cancel` | Patient (Owner) | Cancel a `booked` appointment owned by the user |
| `PATCH` | `/appointments/:id/status` | Doctor | Advance status sequentially (`booked` → `checked-in` → `in-consultation` → `completed`) |
| `GET` | `/health` | Public | API health check |

## 14. Authentication and Authorization

- Passwords are hashed on save using `bcryptjs` (10 salt rounds) and stored with `select: false` so password hashes are never returned in API responses.
- `POST /auth/login` issues a JWT containing `{ id, role }` signed with `JWT_SECRET` and `expiresIn: '1h'`.
- `authGuard` validates `Authorization: Bearer <token>`, sets `req.user = { id, role }`, and returns `401` for missing, invalid, or expired tokens.
- `authorize(...roles)` enforces role-based access control and returns `403` when a role lacks permission.
- On the frontend, `AuthContext` persists `token` and `user` in `localStorage`, Axios attaches the Bearer token automatically, and `401` responses trigger `logout()` and redirect to `/`.

## 15. Richardson Maturity Model

MediSlot implements **Richardson Maturity Model Level 2**: it exposes resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`), uses appropriate HTTP methods (`GET`, `POST`, `PATCH`), and returns semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not qualify as Level 3 because JSON responses do not include hypermedia (`HATEOAS`) `_links` controls for state transitions.

## 16. Bundle Size Before and After Lazy Loading

Measured from actual `npm run build` (`vite build`) runs on the completed Phase 2 frontend before and after converting `DoctorPanel` to `React.lazy(() => import('./pages/DoctorPanel'))` with `Suspense`:

| Build | Main JS bundle size |
|---|---|
| Before lazy loading | 284.13 kB (gzip: 91.36 kB) |
| After lazy loading | 279.24 kB (gzip: 91.11 kB) |

## 17. DoctorPanel Chunk Information

- **Generated Chunk Filename**: `dist/assets/DoctorPanel-BM-dRl-L.js`
- **Chunk Size**: `6.43 kB` (gzip: `2.11 kB`)
- **Initial Main Bundle**: `dist/assets/index-CUmw-xcd.js` (`279.24 kB`, gzip: `91.11 kB`)

### How to Capture Lazy Loading Evidence in Browser DevTools

1. Run `cd frontend` and `npm run build` to capture terminal output showing `dist/assets/DoctorPanel-BM-dRl-L.js` as a separate chunk.
2. Start the preview or dev server (`npm run preview` or `npm run dev`), open Chrome DevTools → **Network** tab, select **JS** filter, and set throttling to **Slow 3G**.
3. Log in as a patient and visit `/book` or `/my-appointments`; confirm `DoctorPanel-*.js` is **not** downloaded.
4. Log in as `doctor@medislot.com` and navigate to `/doctor`; observe the `Loading doctor tools...` Suspense fallback briefly and capture the Network tab showing `DoctorPanel-*.js` downloading on demand.

## 18 & 19. Cache Performance Testing (`node-cache`)

Measured across six live HTTP requests to `GET /api/v1/doctors` (`node-cache` key `doctors:all`, TTL `60s`), invalidating the cache between misses using `PATCH /api/v1/doctors/:id`:

| Request | Cache Status | Response Time |
|---|---|---|
| MISS 1 | MISS | 3.68 ms |
| MISS 2 | MISS | 1.83 ms |
| MISS 3 | MISS | 1.66 ms |
| HIT 1 | HIT | 1.19 ms |
| HIT 2 | HIT | 0.66 ms |
| HIT 3 | HIT | 0.68 ms |
| Average MISS | | 2.39 ms |
| Average HIT | | 0.84 ms |

*(Corresponding server-side `requestLogger` execution times were 2.79 ms, 1.21 ms, 1.13 ms [avg 1.71 ms] for MISS and 0.38 ms, 0.20 ms, 0.28 ms [avg 0.29 ms] for HIT.)*

Serving `GET /api/v1/doctors` from in-memory `node-cache` reduced average end-to-end response time from **2.39 ms** to **0.84 ms** (about **2.85× faster**) by bypassing MongoDB query serialization and network round-trips.

## 20. EventEmitter Asynchronous Processing

- `backend/events/appointmentEvents.js` exports a singleton `AppointmentEventEmitter` extending Node.js `EventEmitter`.
- `backend/listeners/reminderListener.js` registers a single `appointment-booked` listener once on server startup (`server.js`), wrapped in `try/catch` so listener errors are logged without crashing the server.
- After saving a new appointment, `createAppointment` emits `appointment-booked` with `{ appointmentNo, doctorName, date, timeSlot }` and immediately returns HTTP `201`, while the listener runs an asynchronous 2-second simulated SMS reminder.

**Captured Console Evidence (`POST /api/v1/appointments`)**:

```text
[REMINDER] start 2026-12-08T08:32:03.315Z | appointmentNo=MS1796718723310294 | doctor=Dr. Ananya Sharma | date=2026-12-28 | slot=09:00
[POST] [/api/v1/appointments] [201] [7.36 ms]
[REMINDER] done 2026-12-08T08:32:05.326Z | appointmentNo=MS1796718723310294
```

The `requestLogger` line for HTTP `201` (`7.36 ms`) completes immediately before `[REMINDER] done` fires `~2.01 seconds` later.

## 21. Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running three Node.js instances behind a load balancer causes in-process `node-cache` instances to diverge and serve stale doctor availability after an update on another node, while in-process `EventEmitter` reminders remain tied to a single process and are lost on restart. Furthermore, concurrent booking requests for the same doctor, date, and slot on separate instances can both pass application-level `findOne` checks before writing, causing double-bookings. To scale safely, replace `node-cache` with a shared **Redis** cache across all instances, offload `appointment-booked` reminders to a durable distributed queue/broker such as **BullMQ (Redis)** or **RabbitMQ**, and enforce slot uniqueness in MongoDB using a **partial unique compound index** (`{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }`) alongside atomic booking/transaction logic. Stateless **JWT authentication** allows any backend instance to verify requests directly from the signed token without process-local session state or sticky sessions.

## 22. Postman Testing Instructions

1. Start MongoDB, seed the database (`cd backend; npm run seed`), and start the backend (`npm run dev`).
2. Base URL: `http://localhost:5000/api/v1`.
3. Test `POST /auth/login` with `patient@medislot.com`, `doctor@medislot.com`, and `admin@medislot.com` to obtain Bearer tokens.
4. Set `Authorization: Bearer <token>` on protected requests:
   - `GET /doctors` (observe `X-Cache: MISS` then `X-Cache: HIT` in Response Headers).
   - `PATCH /doctors/:id` as doctor/admin, then `GET /doctors` (observe `X-Cache: MISS` with updated availability).
   - `POST /appointments` with `{ doctorId, date, timeSlot, visitType }` (`201`), repeat same slot (`409`), test invalid/past date or invalid slot or invalid ObjectId (`400`).
   - `GET /appointments/my`, `PATCH /appointments/:id/cancel` (`200` for owner's `booked`, `403` for non-owner, `400` if already `checked-in`/`cancelled`).
   - `PATCH /appointments/:id/status` as doctor sequentially (`checked-in` → `in-consultation` → `completed`; skipped/backward returns `400`).

## 23. Screenshot Checklist (For Final PDF Submission)

*(Screenshots have not been pre-captured; follow the steps below to capture each item manually.)*

- [ ] `MyAppointmentsPage` with `AppointmentCard`s and status badges (`http://localhost:5173/my-appointments`).
- [ ] `MyAppointmentsPage` showing both `Status` and `Visit Type` combined filters active.
- [ ] Postman `POST /api/v1/appointments` returning `201 Created` with `appointmentNo` and server-calculated `fee`.
- [ ] Postman double-booking attempt on the same doctor/date/slot returning `409 Conflict`.
- [ ] Terminal showing `npm run build` (`vite build`) output with separate `DoctorPanel-*.js` chunk.
- [ ] Browser DevTools **Network** tab under **Slow 3G** showing `DoctorPanel-*.js` loading only upon visiting `/doctor`.
- [ ] Postman response headers showing `X-Cache: MISS` on initial `GET /api/v1/doctors`.
- [ ] Postman response headers showing `X-Cache: HIT` on subsequent `GET /api/v1/doctors`.
- [ ] Backend terminal console log showing `[POST] [/api/v1/appointments] [201]` before `[REMINDER] done`.
- [ ] Postman validation error response (`400 Bad Request` on invalid phone, past date, invalid slot, or invalid ObjectId).
