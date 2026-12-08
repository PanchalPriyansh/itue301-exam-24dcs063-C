# MediSlot – Clinic Appointment Booking System

**ITUE301: Advanced Web Development Frameworks – Open-Book Practical Examination (Set B)**
Roll No: 24DCS063 · Batch: 5CSE1C · DEPSTAR, CHARUSAT

MediSlot is a full-stack web platform for a multi-speciality clinic. Patients register, book a slot with a doctor (in-person or video), and track the visit from booking to consultation. Doctors move each appointment through its statuses and manage availability. The doctor list is served from an in-memory cache, and SMS reminders run in the background without slowing the API.

## Tech Stack

| Layer    | Technology                                                    |
| -------- | ------------------------------------------------------------- |
| Frontend | React 19 (Vite), React Router, Context API, `React.lazy`      |
| Backend  | Node.js, Express.js 4 (REST API under `/api/v1`)              |
| Database | MongoDB Atlas with Mongoose                                   |
| Other    | jsonwebtoken (JWT, 1 h), bcrypt, node-cache, Node.js `events` |

## Repository Structure

```
/backend
  server.js                 app entry (node server.js / npm start)
  seed.js                   seeds 6 doctors + demo accounts
  config/                   db connection, constants (slots, statuses, fee rule)
  models/                   User, Doctor, Appointment (Mongoose schemas)
  middleware/               requestLogger, authGuard, authorize, validateAppointment, notFound, errorHandler
  controllers/ routes/      auth, doctors, appointments
  events/appointmentEvents.js     custom EventEmitter (single shared instance)
  listeners/reminderListener.js   simulated 2-second SMS reminder
  utils/                    cache (node-cache), asyncHandler, date helpers
/frontend
  src/pages/                LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel (lazy)
  src/components/           AppointmentCard, NavBar, ProtectedRoute, Loader, PageHeader, ConfirmDialog, Footer
  src/context/              AuthContext + AuthProvider ({ user, token, role, login(), logout() })
  src/api/client.js         fetch wrapper using VITE_API_URL
/docs                       saved build outputs and cache timing measurements
```

## Prerequisites

- Node.js 18+ and npm
- A MongoDB Atlas cluster (free tier is enough) or a local MongoDB server

## MongoDB Setup

1. In MongoDB Atlas, create a project and a free cluster.
2. Under **Database Access**, add a database user (username and password).
3. Under **Network Access**, add your current IP address (or `0.0.0.0/0` for testing).
4. Click **Connect → Drivers** and copy the connection string. Add the database name `medislot` before the `?`:
   `mongodb+srv://<user>:<password>@<cluster-host>/medislot?retryWrites=true&w=majority`
5. Put it in `backend/.env` as `MONGO_URI`. Mongoose creates the `users`, `doctors` and `appointments` collections and their indexes automatically.

> **Note:** some networks block the DNS SRV lookup used by `mongodb+srv://` (error `querySrv ECONNREFUSED`). In that case, use the standard connection string from Atlas (**Connect → Drivers → older driver version**), which lists the three `...shard-00-0X...:27017` hosts with `ssl=true&replicaSet=...&authSource=admin`.

For a local server, use `MONGO_URI=mongodb://127.0.0.1:27017/medislot`.

## Running the Project

### 1. Backend (Express API on port 5000)

```bash
cd backend
npm install
cp .env.example .env        # then fill in MONGO_URI and JWT_SECRET
npm run seed                # 6 doctors (one unavailable) + demo accounts
npm start                   # same as: node server.js
```

`backend/.env` variables:

| Variable     | Purpose                                       |
| ------------ | --------------------------------------------- |
| `MONGO_URI`  | MongoDB connection string (database `medislot`) |
| `JWT_SECRET` | Secret used to sign JWTs                      |
| `PORT`       | API port (default `5000`)                     |
| `CLIENT_URL` | Frontend origin allowed by CORS (`http://localhost:5173`) |

Health check: `GET http://localhost:5000/api/v1/health`

### 2. Frontend (React + Vite on port 5173)

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api/v1
npm run dev                 # http://localhost:5173
npm run build               # production build in dist/
```

### Demo Accounts (created by `npm run seed`)

| Role    | Email                  | Password      |
| ------- | ---------------------- | ------------- |
| Patient | `patient@medislot.com` | `Patient@123` |
| Doctor  | `doctor@medislot.com`  | `Doctor@123`  |
| Admin   | `admin@medislot.com`   | `Admin@123`   |

The doctor and admin roles are set directly in the database by the seed script. `POST /auth/register` always creates a `patient` and ignores any `role` sent by the client.

## Business Rules

- **Time slots:** 09:00 to 12:30, every 30 minutes (8 slots).
- **Fee:** the doctor's `consultationFee`, or 80% of it, rounded to the nearest rupee, for a `video` visit. The fee is always calculated on the server.
- **Status flow:** `booked → checked-in → in-consultation → completed` (forward only, one step at a time). `cancelled` is allowed only from `booked`, and only for the owner.
- **Clash rule:** a doctor cannot have two non-cancelled appointments on the same date and slot (`409`). Dates are stored at midnight UTC so same-day bookings compare equal. A cancelled slot can be booked again.

## REST API (`/api/v1`)

| Method | Endpoint                    | Access     | Description                                 |
| ------ | --------------------------- | ---------- | ------------------------------------------- |
| POST   | `/auth/register`            | Public     | Register a patient (bcrypt-hashed password) |
| POST   | `/auth/login`               | Public     | Returns a JWT with `id` and `role` (1 h)    |
| GET    | `/doctors`                  | Public     | List doctors with fees (cached, `X-Cache`)  |
| PATCH  | `/doctors/:id`              | Doctor     | Toggle `isAvailable` and invalidate the cache |
| POST   | `/appointments`             | Patient    | Book an appointment (`201` / `400` / `409`) |
| GET    | `/appointments/my`          | Patient    | Own appointments, newest first, doctor populated |
| GET    | `/appointments`             | Doctor/Admin | All appointments (for the Doctor Panel)   |
| PATCH  | `/appointments/:id/cancel`  | Owner only | Cancel a `booked` appointment (`403` if not owner) |
| PATCH  | `/appointments/:id/status`  | Doctor     | Move to the next status only                |

Errors are always `{ "success": false, "message": "..." }` with no stack trace. Status codes used: 200, 201, 400, 401, 403, 404, 409, 500. Mongoose errors are mapped: `ValidationError → 400`, duplicate key `11000 → 409`, `CastError → 400`.

## Richardson Maturity Model

The MediSlot API reaches **Level 2**: it exposes separate resources (`/doctors`, `/appointments`, `/appointments/:id/status`) and uses the HTTP verbs GET, POST and PATCH for their intended meaning, with proper status codes (201, 400, 401, 403, 404, 409).
It does not reach Level 3 because the responses contain no hypermedia links (HATEOAS) telling the client which actions it can take next.

## Bundle Size: Before and After Lazy Loading

`DoctorPanel` is loaded with `React.lazy(() => import('./pages/DoctorPanel'))` inside `<Suspense fallback="Loading doctor tools…">`, so patients never download it. Build outputs are saved in [`docs/build-before-lazy.txt`](docs/build-before-lazy.txt) and [`docs/build-after-lazy.txt`](docs/build-after-lazy.txt).

| Build                              | Main JS bundle (`index-*.js`)  | DoctorPanel chunk                              |
| ---------------------------------- | ------------------------------ | ---------------------------------------------- |
| Before lazy loading (static import) | 288.57 kB (gzip 89.79 kB)     | included in main bundle                        |
| After lazy loading (`React.lazy`)  | 285.03 kB (gzip 89.57 kB)      | `DoctorPanel-*.js` 5.82 kB + `DoctorPanel-*.css` 2.79 kB |

## Cache Timing: `GET /api/v1/doctors`

The doctor list is cached with node-cache under the key `doctors:all`, with a 60-second TTL. The `X-Cache` header says `MISS` (read from MongoDB) or `HIT` (served from memory). `PATCH /doctors/:id` calls `cache.del('doctors:all')`, so the next GET is a MISS.

The times below are client response times measured with `curl` (`%{time_total}`) against the running API (local server, MongoDB Atlas). Before each MISS the cache was cleared with `PATCH /doctors/:id`; each HIT is the request straight after it. Raw values are in [`docs/cache-timings.txt`](docs/cache-timings.txt).

| Request     | X-Cache: MISS (ms) | X-Cache: HIT (ms) |
| ----------- | ------------------ | ----------------- |
| 1           | 77.20              | 1.25              |
| 2           | 66.16              | 1.14              |
| 3           | 45.31              | 22.26             |
| **Average** | **62.89**          | **8.22**          |

A cache HIT averaged 8.22 ms against 62.89 ms for a MISS (two of the three HITs took about 1.2 ms, roughly 50× faster; the third was slowed by OS timing noise), because a HIT is answered from process memory with no network round trip to MongoDB Atlas, while every MISS pays for the database query and network latency.

## Event-Driven Reminder

`events/appointmentEvents.js` exports one shared instance of a class that extends `EventEmitter`. After an appointment is saved and the `201` response has been sent, the controller emits `appointment-booked` with `{ appointmentNo, doctorName, date, timeSlot }`. `listeners/reminderListener.js`, registered once in `server.js`, simulates a 2-second SMS. Errors inside it are caught and logged. Example console output:

```
[POST] [/api/v1/appointments] [201] [352.07 ms]
[REMINDER] start 2026-12-08T08:09:52.945Z | MS1796717392744705 | Dr. Rohan Desai on 2027-03-20 at 11:30
[REMINDER] done  2026-12-08T08:09:54.946Z | SMS reminder sent for MS1796717392744705
```

## Scaling Analysis (3 instances behind a load balancer)

- **node-cache:** each instance keeps its own copy. A `PATCH /doctors/:id` on instance A clears only A's cache, so B and C keep serving stale availability for up to 60 s. Replace it with a shared cache such as **Redis**, so one `DEL doctors:all` invalidates the list for everyone.
- **EventEmitter:** it is in-process, so the reminder is lost if that instance crashes or restarts mid-delay, and no other instance can pick it up. Replace it with a durable **message queue** (BullMQ on Redis, RabbitMQ) plus separate worker processes with retries.
- **Clash check:** the `findOne`-then-`create` check is a race. If two patients book the same slot on two instances at the same moment, both reads find nothing and both inserts succeed. Enforce it in the database with a **unique partial index** on `{ doctorId, date, timeSlot }` (where `status ≠ cancelled`), and return `409` on error `11000`.
- Together these make the API instances **stateless**: no data lives inside a process (JWT auth already needs no session), so any instance can serve any request and instances can be added or removed freely.

## Frontend Highlights

- **Routes:** `/` → LoginPage; `/book` and `/my-appointments` need a token; `/doctor` is lazy and for doctors only (other roles are redirected to `/my-appointments`). `ProtectedRoute` sends users without a token to `/`.
- **AppointmentCard** is presentational, with props `appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel`. It shows the date as DD/MM/YYYY, a status pill coloured from a colour-map object (blue / teal / orange / green / grey), a `VIDEO` tag, and a Cancel button only while the status is `booked`.
- **BookAppointmentPage** uses controlled inputs. The *Payable fee* is derived during render (not stored in state). On success it shows the returned appointment number, otherwise the server error (for example the `409` message).
- **MyAppointmentsPage:**
  - Fetches `/appointments/my` with a Bearer token in `useEffect`, using the `appointments`, `loading` and `error` states (`loading` is reset in `finally`).
  - A `401` logs the user out and redirects to `/`.
  - Status and visit-type filters combine client-side, without a new request.
  - Cancelling updates only that item from the PATCH response.
