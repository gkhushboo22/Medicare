# MediCare — Healthcare Appointment Platform

MediCare is a full-stack MERN healthcare appointment booking application where patients can browse doctors and medical services, book and pay for slots online (Stripe Checkout in INR test mode) or with cash, and manage bookings; doctors can log in to manage appointments, availability, and schedules; and an admin can manage doctors and services.

> **Status:** All 5 phases (bug fixes, security hardening, appointment/service/contact backend, public frontend, doctor portal, and admin panel) are complete.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js (ES Modules), Express 5, Mongoose (MongoDB), Clerk (`@clerk/express`), JWT (`jsonwebtoken`), `bcryptjs`, Cloudinary, Multer, Stripe |
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router 7, `@clerk/clerk-react`, `lucide-react` |

---

## Project Structure

```text
medicare/
├── backend/
│   ├── config/
│   │   └── db.js                          # MongoDB connection with error handling
│   ├── controllers/
│   │   ├── doctorController.js            # Doctor CRUD, login (bcrypt), availability
│   │   ├── serviceController.js           # Service CRUD + Cloudinary uploads
│   │   ├── appointmentController.js       # Doctor booking, stats, Stripe verification
│   │   ├── serviceAppointmentController.js# Service booking, counts sync, Stripe verification
│   │   └── contactController.js           # Contact form persistence & admin list
│   ├── middlewares/
│   │   ├── adminAuth.js                   # Clerk user ID === MAJOR_ADMIN_ID
│   │   ├── patientAuth.js                 # Requires Clerk patient session
│   │   ├── doctorAuth.js                  # Requires Doctor Bearer JWT
│   │   ├── anyAuth.js                     # Accepts Clerk session OR Doctor JWT
│   │   └── multer.js                      # Disk storage (image filter, 5 MB limit)
│   ├── models/
│   │   ├── Doctor.js
│   │   ├── Service.js
│   │   ├── Appointment.js
│   │   ├── ServiceAppointment.js
│   │   └── ContactMessage.js
│   ├── routes/
│   │   ├── doctorRouter.js                # /api/doctors
│   │   ├── serviceRouter.js               # /api/services
│   │   ├── appointmentRouter.js           # /api/appointments
│   │   ├── serviceAppointmentRouter.js    # /api/service-appointments
│   │   └── contactRouter.js               # /api/contact
│   ├── utils/
│   │   ├── cloudinary.js                  # Upload/delete helpers + temp cleanup
│   │   ├── escapeRegex.js                 # Escapes user input in RegExp searches
│   │   ├── schedule.js                    # Slot normalization & validation
│   │   └── stripe.js                      # Stripe client & frontend redirect helper
│   ├── .env.example
│   ├── package.json
│   └── server.js                          # Express app entry point
├── frontend/
│   ├── src/
│   │   ├── assets/                        # Images & dummyStyles.js
│   │   ├── components/                    # Navbar, DoctorNavbar, DoctorProtectedRoute, Banner, HomeDoctors, Certifications, Testimonials, Footer, Toast
│   │   ├── pages/                         # Home, Doctors, DoctorDetail, Services, ServiceDetail, Appointments, Contact, PaymentSuccess, PaymentCancel, DoctorLogin, DoctorDashboard, DoctorAppointments, DoctorEditProfile, AdminDashboard
│   │   ├── utils/
│   │   │   ├── api.js                     # API wrapper (VITE_API_URL) & formatting helpers
│   │   │   └── doctorAuth.js              # doctorToken_v1 storage & JWT decode helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## Environment Variables

Copy `.env.example` to `.env` in both `backend/` and `frontend/` and fill in your real values. **Never commit `.env` files to Git.**

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas or local connection string |
| `JWT_SECRET` | Yes | Long random string used to sign Doctor JWT tokens |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name for doctor/service images |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key (`pk_test_...`) |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key (`sk_test_...`) |
| `STRIPE_SECRET_KEY` | For Online pay | Stripe test secret key (`sk_test_...`) |
| `FRONTEND_URL` | Yes | Frontend origin for Stripe redirect URLs (e.g. `http://localhost:5173`) |
| `MAJOR_ADMIN_ID` | Yes | Clerk User ID allowed to perform admin actions |
| `PORT` | Optional | Backend server port (defaults to `4000`) |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key (`pk_test_...`) |
| `VITE_API_URL` | Yes | Backend API base URL (e.g. `http://localhost:4000`) |

---

## Local Setup & Running

### 1. Prerequisites
- Node.js 18+ (tested with Node 22)
- MongoDB Atlas cluster (or local MongoDB)
- Clerk account (for patient & admin authentication)
- Cloudinary account (for image uploads)
- Stripe account in **Test mode** (for online INR payments)

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
# Edit .env with your credentials
npm start
```
The backend runs on `http://localhost:4000`. Visit `http://localhost:4000/` to confirm it responds with `API WORKING`.

### 3. Frontend Setup
In a second terminal:
```bash
cd frontend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
# Edit .env with VITE_CLERK_PUBLISHABLE_KEY and VITE_API_URL
npm run dev
```
The frontend runs on `http://localhost:5173`.

### 4. Production Build (Frontend)
```bash
cd frontend
npm run build
npm run preview
```

---

## Authentication & Security Model

MediCare uses **three distinct roles**:

1. **Patient (Clerk)** — Signs in through Clerk. All patient booking routes read the user ID strictly from the verified Clerk session (`getAuth(req)`), never from query strings, request bodies, or mobile numbers alone.
2. **Doctor (JWT)** — Logs in via `POST /api/doctors/login`. Passwords are hashed with `bcryptjs`; legacy plain-text passwords are automatically upgraded to bcrypt hashes on first matching login. Token is stored in `localStorage` under `doctorToken_v1` and sent as `Authorization: Bearer <token>`.
3. **Admin (Clerk)** — A Clerk user whose `userId` strictly matches `process.env.MAJOR_ADMIN_ID`.

Additional protections:
- `GET /api/doctors` excludes `password` at both the MongoDB aggregation `$project` stage and response mapping (including inside `raw`).
- All RegExp search terms are escaped via `utils/escapeRegex.js`.
- Fees/prices are always read from MongoDB during booking creation, never trusted from the client.
- Double booking is blocked for both regular and rescheduled slots.
- Stripe payments are verified directly with Stripe on the server (`payment_status === "paid"`, currency `inr`, exact amount match) before marking an appointment `Paid` and `Confirmed`.
- Multer accepts image files only (`png`, `jpg`, `jpeg`, `webp`) up to `5 MB`; field name is `"image"`.

---

## API Reference

Base URL: `http://localhost:4000`

### Doctors (`/api/doctors`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | List/search doctors (`?q=&page=&limit=`) with booking stats & earnings |
| `GET` | `/:id` | Public | Get single doctor details |
| `POST` | `/login` | Public | Doctor login (returns JWT + doctor profile) |
| `POST` | `/` | Admin | Create doctor (`multipart/form-data`, image field `"image"`) |
| `PUT` | `/:id` | Doctor (self) | Update profile, password, schedule, or image |
| `POST` | `/:id/toggle-availability` | Doctor (self) | Toggle `Available` / `Unavailable` |
| `DELETE` | `/:id` | Admin | Delete doctor (and Cloudinary image) |

### Services (`/api/services`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | List all services |
| `GET` | `/:id` | Public | Get single service details |
| `POST` | `/` | Admin | Create service (`multipart/form-data`, image field `"image"`) |
| `PUT` | `/:id` | Admin | Update service details, slots, or image |
| `DELETE` | `/:id` | Admin | Delete service (and Cloudinary image) |

### Doctor Appointments (`/api/appointments`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/` | Patient (Clerk) | Create appointment (`Cash` or Stripe `Online` INR) |
| `GET` / `POST` | `/verify-payment` | Patient (Clerk) | Verify Stripe Checkout `session_id` server-side |
| `GET` | `/me` | Patient (Clerk) | Logged-in patient's appointments |
| `GET` | `/doctor` | Doctor (JWT) | Logged-in doctor's appointments (`?status=&search=&page=&limit=`) |
| `GET` | `/stats` | Doctor (JWT) | Dashboard counts, earnings, today's count, recent bookings |
| `GET` | `/` | Admin | List all appointments (`?doctorId=&mobile=&status=&search=&page=&limit=`) |
| `GET` | `/:id` | Owner / Doctor / Admin | Get single appointment |
| `PATCH` / `PUT` | `/:id/status` | Assigned Doctor / Admin | Update appointment status |
| `POST` / `PATCH` | `/:id/cancel` | Owner / Doctor / Admin | Cancel appointment |
| `POST` / `PATCH` | `/:id/reschedule` | Owner / Doctor / Admin | Reschedule to another valid, unbooked slot |

### Service Appointments (`/api/service-appointments`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/` | Patient (Clerk) | Book a service (increments `Service.totalAppointments`) |
| `GET` / `POST` | `/verify-payment` | Patient (Clerk) | Verify Stripe Checkout `session_id` server-side |
| `GET` | `/me` | Patient (Clerk) | Logged-in patient's service bookings |
| `GET` | `/` | Admin | List all service bookings |
| `GET` | `/:id` | Owner / Admin | Get single service booking |
| `PATCH` / `PUT` | `/:id/status` | Admin | Update status (syncs `Service.completed` & `Service.canceled`) |
| `POST` / `PATCH` | `/:id/cancel` | Owner / Admin | Cancel booking (increments `Service.canceled`) |
| `POST` / `PATCH` | `/:id/reschedule` | Owner / Admin | Reschedule to another valid, unbooked slot |

### Contact (`/api/contact`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/` | Public | Save a contact message to MongoDB |
| `GET` | `/` | Admin | List submitted contact messages |

---

## Frontend Routes

| Route | Auth | Description |
| --- | --- | --- |
| `/` | Public | Home page (Banner, Featured Doctors, Certifications, Testimonials, Footer) |
| `/doctors` | Public | Search & browse doctors with pagination |
| `/doctors/:id` | Public (Sign-in to book) | Doctor profile, slot picker, booking form (Cash / Stripe INR) |
| `/services` | Public | Browse diagnostic & medical services |
| `/services/:id` | Public (Sign-in to book) | Service info, instructions, slot picker, booking form |
| `/appointments` | Patient (Clerk) | View, cancel, and reschedule doctor & service bookings |
| `/contact` | Public | Validated contact form saved to MongoDB (`POST /api/contact`) |
| `/payment/success` | Patient (Clerk) | Verifies Stripe Checkout `session_id` on server & shows confirmation |
| `/payment/cancel` | Public | Payment canceled state with links back to appointments/catalog |
| `/doctor-admin/login` | Public | Doctor portal login (`POST /api/doctors/login`, saves `doctorToken_v1`) |
| `/doctor-admin/dashboard` | Doctor JWT | Stats cards, earnings, recent appointments, quick status update |
| `/doctor-admin/appointments` | Doctor JWT | Search, filter, update status, and reschedule doctor bookings |
| `/doctor-admin/profile` | Doctor JWT | Edit profile, password, image, schedule, and toggle availability |
| `/admin` | Admin (Clerk `MAJOR_ADMIN_ID`) | Add/list/remove doctors & services, view contact messages |

---

## End-to-End Test Walkthrough

1. Configure all keys in `backend/.env` and `frontend/.env` (see Environment Variables above).
2. Start backend (`cd backend && npm start`) and frontend (`cd frontend && npm run dev`).
3. **Admin**: Sign in with the Clerk user matching `MAJOR_ADMIN_ID`, open `/admin`, add a doctor (with photo, fee, email/password, and a schedule date + slots) and a service (with photo, price, instructions, and slots).
4. **Patient**: Open `/doctors/:id` and `/services/:id`, sign in with Clerk, book a slot using **Cash** or **Online (Stripe test card)**, and confirm the booking appears in `/appointments`.
5. **Doctor**: Open `/doctor-admin/login`, sign in with the doctor credentials created in step 3, check stats on `/doctor-admin/dashboard`, update the appointment status on `/doctor-admin/appointments`, and test toggling availability / editing schedule on `/doctor-admin/profile`.
6. **Contact**: Submit a message on `/contact` and confirm it appears under **Messages** in `/admin`.

---

## Payment Flow (Stripe Test Mode, INR)

1. Patient selects **Online** and books a doctor or service slot.
2. Backend validates the slot, computes the fee/price from MongoDB, creates a `Pending` booking, and creates a Stripe Checkout Session (`currency: "inr"`).
3. Frontend redirects the patient to `checkoutUrl`.
4. After paying (or canceling), Stripe redirects back to:
   - Success: `${FRONTEND_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}&type=<doctor|service>&id=<bookingId>`
   - Cancel: `${FRONTEND_URL}/payment/cancel?type=<doctor|service>&id=<bookingId>`
5. The success page calls `/api/appointments/verify-payment` (or `/api/service-appointments/verify-payment`) so the backend confirms payment directly with Stripe before marking the booking `Paid` and `Confirmed`.

---

## Troubleshooting

- **`MAJOR_ADMIN_ID is not configured` (500 on admin routes):** Set `MAJOR_ADMIN_ID` in `backend/.env` to your Clerk user ID (find it in Clerk Dashboard → Users).
- **`Database connection failed: querySrv ENOTFOUND`:** Confirm your MongoDB Atlas cluster is active (not paused), your `MONGODB_URI` is correct, and DNS/network access allows SRV lookup.
- **`Online payments are not configured`:** Add your Stripe test secret key (`sk_test_...`) to `STRIPE_SECRET_KEY` in `backend/.env`, or choose **Cash** payment.
- **Image upload error (`Cloudinary credentials are not configured`):** Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env`.
- **Upload rejected (`400`):** Ensure the form field is named `"image"`, the file is `PNG`/`JPG`/`JPEG`/`WebP`, and size is `≤ 5 MB`.
