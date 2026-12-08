# MediSlot — Clinic Appointment Booking System (Phase 1)

MediSlot is a full-stack MERN (MongoDB, Express.js, React, Node.js) clinic appointment management application built for **ITUE301 Open-Book Practical Examination (Phase 1)**. It provides role-based workflows for **Patients**, **Doctors**, and **Clinic Administrators**.

## Features

- **Role-Based Access Control (Patient, Doctor, Admin)** with JWT authentication (1-hour expiry) and `bcryptjs` password hashing.
- **Patient Portal**:
  - Public patient registration and login (always enforces `patient` role).
  - Browse doctors with specializations, consultation fees, and real-time availability.
  - Book **in-person** or **video** appointments across 8 clinic slots (`09:00` – `12:30`).
  - Dynamic fee calculation during render (Video consultations receive a 20% discount, i.e., 80% of consultation fee, rounded to nearest rupee) and authoritative server-side fee calculation.
  - View personal appointments with status/visit-type filters and cancel `booked` appointments.
  - Duplicate slot prevention (cancelled slots automatically become available again).
- **Doctor Panel**:
  - View relevant patient appointments.
  - Advance appointment status sequentially: `booked` → `checked-in` → `in-consultation` → `completed`.
  - Toggle doctor availability (`isAvailable`).
- **Admin Dashboard**:
  - Clinic-wide appointment statistics and status overview.
  - View all appointments and registered patients.
  - Manage doctor records (add doctors, edit fee/specialization, toggle availability).

## Tech Stack

- **Frontend**: React 18, Vite, React Router DOM v7, Context API, Axios, CSS
- **Backend**: Node.js, Express.js, Mongoose, MongoDB, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator`, `cors`, `dotenv`

## Folder Structure

```text
MediSlot/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   └── appointmentController.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── scripts/
│   │   └── seed.js
│   ├── utils/
│   │   └── appointmentUtils.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── Loading.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MyAppointmentsPage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   └── global.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Prerequisites

- Node.js (v18+ recommended)
- MongoDB Community Server running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI)
- PowerShell / VS Code terminal

## Installation

Install dependencies for both backend and frontend:

```powershell
cd backend
npm install

cd ..\frontend
npm install
```

## Environment Configuration

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and set your values:

```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=your_super_secret_jwt_key
PORT=5000
CLIENT_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

## Database Seeding

Run the idempotent seed script from `backend/` to populate 4 doctors (including one unavailable doctor) and controlled demo login accounts (Doctor, Admin, and Demo Patient):

```powershell
cd backend
npm run seed
```

Running `npm run seed` multiple times will not create duplicate records.

## Running the Application Locally (Windows PowerShell)

### 1. Start the Backend Server

```powershell
cd backend
npm run dev
```

Or for production start:

```powershell
npm start
```

Backend API runs at `http://localhost:5000/api/v1`.

### 2. Start the Frontend Dev Server

Open a second PowerShell terminal:

```powershell
cd frontend
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Seeded Demo Accounts

| Role | Email | Password | Notes |
|---|---|---|---|
| **Doctor** | `doctor@medislot.com` | `Doctor@123` | Linked to Dr. Ananya Sharma (Cardiology) |
| **Admin** | `admin@medislot.com` | `Admin@123` | Full clinic administration access |
| **Patient** | `patient@medislot.com` | `Patient@123` | Demo patient (or register via `/register`) |

## Available API Endpoints

Base URL: `/api/v1`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register a new patient account |
| `POST` | `/auth/login` | Public | Authenticate user and return 1h JWT |
| `GET` | `/auth/patients` | Admin | List registered patient accounts |
| `GET` | `/doctors` | Public | List all clinic doctors and fees |
| `POST` | `/doctors` | Admin | Add a new doctor record |
| `PATCH` | `/doctors/:id` | Doctor / Admin | Update doctor record or availability |
| `POST` | `/appointments` | Patient | Book an appointment (server fee & slot check) |
| `GET` | `/appointments/my` | Patient | Get logged-in patient's appointments |
| `GET` | `/appointments` | Doctor / Admin | Get clinic/doctor appointments and stats |
| `PATCH` | `/appointments/:id/cancel` | Patient (Owner) | Cancel a `booked` appointment |
| `PATCH` | `/appointments/:id/status` | Doctor | Advance status sequentially |
| `GET` | `/health` | Public | API health check |
