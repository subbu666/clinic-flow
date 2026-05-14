# ClinicFlow — Premium Healthcare SaaS Frontend

A production-grade, premium SaaS frontend for clinics. Built with **React 19 + TanStack Start (Vite 7) + Tailwind v4 + Framer Motion + Axios + Zustand**.

> **Stack note:** the project uses **TanStack Start** (file-based routing) instead of plain `react-router-dom`. URLs, RBAC and behavior match the original spec one-for-one. Files are `.tsx` (TypeScript-strict).

---

## ✨ Features

- 🔐 **Auth flow**: Signup → OTP → Login, Forgot/Reset password, password strength enforcement (Strong/Very Strong required)
- 👥 **RBAC**: `PATIENT` & `DOCTOR` roles with role-based dashboards and protected routes
- 📅 **Appointments**: search by specialty/city, calendar + slots, accept/reject/no-show, status filters
- 📄 **Prescription generator**: live preview, downloadable
- 🩺 **EMR**: patient history, detail modal, mock report upload
- 💳 **Billing**: line items + insurance toggle + receipt preview
- 🏥 **Multi-clinic**: clinic switcher in navbar
- ⚙️ **Settings**: profile + change password
- 🎨 **Premium UI**: glassmorphism, neon (#00F0FF) + gold (#D4AF37) accents, deep-black (#0B0B0F) background, Inter + Poppins
- 🎬 Page transitions, skeleton loaders, toast system, fully responsive

---

## 🧰 Tech Stack

| Layer | Library |
|---|---|
| Framework | React 19 + TanStack Start (Vite 7) |
| Routing | TanStack Router (file-based) |
| Styling | Tailwind CSS v4 (oklch tokens in `src/styles.css`) |
| Animation | Framer Motion |
| HTTP | Axios |
| State | Zustand (with `persist`) |
| Forms / Validation | Custom validators in `src/utils/validators.ts` |
| Toasts | Sonner |
| Icons | lucide-react |

---

## 📁 Folder Structure

```
src/
├── assets/                       # static assets
├── components/
│   ├── ui/                       # FloatingInput, OTPInput, NeonButton, PasswordStrengthMeter + shadcn primitives
│   ├── auth/                     # AuthCard, RoleSelector
│   ├── dashboard/                # (stat cards inlined in Dashboard page)
│   ├── modals/                   # GlassModal (welcome / success / confirm)
│   └── rbac/                     # ProtectedRoute, RoleBasedRoute
├── pages/                        # page components (Login, Signup, OTPVerification, Dashboard, etc.)
├── layouts/
│   ├── AuthLayout.tsx
│   └── MainLayout.tsx
├── routes/                       # TanStack file-based routes (the actual router)
│   ├── __root.tsx
│   ├── index.tsx                 # /  (redirects to /login or /dashboard)
│   ├── _auth.tsx                 # pathless layout → renders <AuthLayout />
│   ├── _auth.login.tsx           # /login
│   ├── _auth.signup.tsx          # /signup
│   ├── _auth.otp-verification.tsx
│   ├── _auth.forgot-password.tsx
│   ├── _auth.reset-password.tsx
│   ├── _app.tsx                  # pathless layout → checks auth, renders <MainLayout />
│   ├── _app.dashboard.tsx        # /dashboard
│   ├── _app.book-appointment.tsx
│   ├── _app.doctors.tsx
│   ├── _app.patients.tsx
│   ├── _app.emr.tsx
│   ├── _app.billing.tsx
│   └── _app.settings.tsx
├── routes-config/AppRoutes.ts    # route URL manifest (parity with spec)
├── context/AuthContext.tsx       # Zustand auth store (user, token, role, clinics)
├── services/
│   ├── api.ts                    # Axios instance + interceptors + mock helpers
│   ├── authService.ts
│   ├── appointmentService.ts
│   └── userService.ts
├── hooks/useCountdown.ts
├── utils/validators.ts           # email + password strength
└── styles.css                    # Tailwind v4 design system (oklch tokens)
```

---

## 🌐 Environment

`.env`
```
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 🔑 Demo Credentials

The app stores accounts in `localStorage` (mock backend). To try it:
1. Go to `/signup`, create an account (Patient or Doctor)
2. On the OTP screen, enter `123456` (this is the dev OTP)
3. Log in with the credentials you created

---

## 🔌 Mock API Reference (for backend implementation)

All services use `setTimeout` to simulate latency and return JSON shaped exactly like the future real backend should respond. To wire a real backend, **only `src/services/*` need to change** — replace the mock helpers with real `api.get/post/put/delete` calls. The Axios baseURL, JWT interceptor, and 401 handler are already in place.

### Auth (`authService.ts`)

| Method | Endpoint | Request Body | Response | Notes |
|---|---|---|---|---|
| POST | `/auth/signup` | `{ name, email, password, role: "PATIENT" \| "DOCTOR" }` | `{ message, email, devOtp }` | Send OTP via email. `devOtp` is mock-only. |
| POST | `/auth/verify-otp` | `{ email, otp }` | `{ message }` | 400 on invalid OTP. |
| POST | `/auth/resend-otp` | `{ email }` | `{ message }` | Throttle on backend. |
| POST | `/auth/login` | `{ email, password }` | `{ user: { id, name, email, role }, token }` | Returns JWT. |
| POST | `/auth/forgot-password` | `{ email }` | `{ message }` | Always 200 (don't leak email existence). |
| POST | `/auth/reset-password` | `{ email, password, token? }` | `{ message }` | Real backend should accept a reset token from the email link. |

### Appointments (`appointmentService.ts`)

| Method | Endpoint | Query / Body | Response |
|---|---|---|---|
| GET  | `/doctors` | `?specialty=&city=` | `Doctor[]` |
| GET  | `/doctors/:id/slots` | `?date=YYYY-MM-DD` | `{ slot: string; available: boolean }[]` |
| POST | `/appointments` | `{ doctorId, doctorName, patientId, patientName, date, slot, reason? }` | `Appointment` |
| GET  | `/appointments` | `?userId=&role=PATIENT\|DOCTOR` | `Appointment[]` |
| GET  | `/appointments/all` | (doctor scope) | `Appointment[]` |
| PATCH | `/appointments/:id/status` | `{ status: "PENDING"\|"CONFIRMED"\|"COMPLETED"\|"NO_SHOW"\|"REJECTED" }` | `{ id, status }` |

```ts
type Doctor = {
  id: string; name: string; specialty: string;
  city: string; clinic: string; rating: number;
  experience: number; fee: number;
};

type Appointment = {
  id: string;
  doctorId: string; doctorName: string;
  patientId: string; patientName: string;
  date: string;       // ISO
  slot: string;       // "10:30 AM"
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "REJECTED";
  reason?: string;
};
```

### Patients / EMR / Prescriptions / Billing (`userService.ts`)

| Method | Endpoint | Body | Response |
|---|---|---|---|
| GET  | `/patients` | — | `PatientRecord[]` |
| GET  | `/patients/:id` | — | `PatientRecord \| null` |
| POST | `/prescriptions` | `{ patientName, diagnosis, medicines: Medicine[], notes? }` | `Prescription` |
| GET  | `/prescriptions` | `?patient=` | `Prescription[]` |
| POST | `/bills` | `{ patientName, items: BillItem[], insurance: boolean, insuranceCoverage: number }` | `Bill` |
| GET  | `/bills` | `?patient=` | `Bill[]` |
| PATCH | `/me` | `{ name?, email? }` | `User` |
| PATCH | `/me/password` | `{ current, next }` | `{ ok: true }` |

```ts
type PatientRecord = {
  id: string; name: string; age: number;
  gender: "M" | "F"; lastVisit: string;
  diagnosis: string;
  history: { date: string; note: string; doctor: string }[];
};

type Medicine = { name: string; dose: string; frequency: string; duration: string };

type Prescription = {
  id: string; patientName: string; diagnosis: string;
  medicines: Medicine[]; notes?: string; createdAt: string;
};

type BillItem = { label: string; amount: number };
type Bill = {
  id: string; patientName: string;
  items: BillItem[];
  insurance: boolean; insuranceCoverage: number;
  total: number; createdAt: string;
};
```

### Auth headers (already wired)

The Axios instance attaches `Authorization: Bearer <token>` automatically from the Zustand store. On `401` responses, the user is logged out and a toast is shown.

---

## 🛡 RBAC Matrix

| Route | PATIENT | DOCTOR |
|---|---|---|
| `/dashboard` | ✅ patient view | ✅ doctor view |
| `/book-appointment` | ✅ | (hidden in nav) |
| `/doctors` | ✅ browse | ✅ appointment management |
| `/patients` | ✅ view prescriptions | ✅ prescription studio |
| `/emr` | (hidden) | ✅ |
| `/billing` | ✅ view bills | ✅ generate bills |
| `/settings` | ✅ | ✅ |

`ProtectedRoute` and `RoleBasedRoute` live in `src/components/rbac/ProtectedRoute.tsx` for components that need finer-grained checks. The `_app.tsx` pathless layout already enforces auth at the route level.

---

## 🧪 Running Locally

```bash
bun install
bun dev
```

Visit the URL printed in the terminal (usually `http://localhost:8080`).

---

## 🔧 Backend Integration Guide

To swap the mock layer for a real backend:

1. Set `VITE_API_BASE_URL` to your backend URL.
2. Open each file in `src/services/` and replace the body of each function with real Axios calls, e.g.:

```ts
// Before (mock)
async login(input) { ... return mock({ user, token: fakeToken(...) }); }

// After (real)
async login(input) {
  const { data } = await api.post("/auth/login", input);
  return data; // backend returns { user, token }
}
```

3. Make sure your backend matches the request/response shapes documented above.
4. Implement the role enum (`PATIENT | DOCTOR`) and return it in `/auth/login` and `/auth/signup` responses.

That's it — no other frontend changes are needed.

---

## 🎨 Design Tokens

Defined in `src/styles.css` (oklch):

| Token | Purpose |
|---|---|
| `--background` | `#0B0B0F`-equivalent deep black |
| `--neon` | Neon blue `#00F0FF`-equivalent |
| `--gold` | Premium gold `#D4AF37`-equivalent |
| `--glass-bg` / `--glass-border` | Glassmorphism cards |
| `--glow-neon` / `--glow-gold` | Neon-glow box-shadows |

Utility classes: `.glass-card`, `.neon-border`, `.gold-border`, `.gradient-text-neon`, `.gradient-text-gold`.

Custom button variants live in `src/components/ui/NeonButton.tsx`: `neon`, `gold`, `glass`, `ghost`.

---

© ClinicFlow — Premium healthcare OS
