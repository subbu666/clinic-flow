# ClinicFlow Backend

A production-grade healthcare SaaS backend API built with Node.js, Express.js, and MongoDB Atlas. Features JWT authentication with OTP verification, role-based access control, appointment scheduling, AI-powered prescription suggestions via Groq, electronic medical records (EMR), billing with insurance support, and transactional email via Brevo.

---

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| Node.js + Express.js | REST API framework |
| MongoDB Atlas + Mongoose | Document database & ODM |
| JWT (jsonwebtoken) | Stateless authentication (access tokens) |
| bcryptjs | Password hashing |
| Brevo (Sendinblue) | Transactional email service |
| Groq SDK | AI-powered prescription suggestions |
| cors | Cross-origin resource sharing |
| cookie-parser | Cookie parsing middleware |
| dotenv | Environment variable management |

---

## Project Structure

```
clinicflow-backend/
├── src/
│   ├── config/
│   │   ├── db.js              # MongoDB Atlas connection
│   │   ├── brevo.js           # Brevo email client config
│   │   └── groq.js            # Groq AI client config
│   ├── constants/
│   │   └── roles.js           # RBAC role definitions
│   ├── controllers/
│   │   ├── authController.js       # Auth: signup, login, OTP, password reset
│   │   ├── appointmentController.js # Appointments: booking, slots, status
│   │   ├── userController.js       # Patients & EMR management
│   │   ├── prescriptionController.js # Prescriptions with AI integration
│   │   └── billingController.js    # Billing & invoicing
│   ├── middlewares/
│   │   ├── authMiddleware.js   # JWT verification
│   │   ├── roleMiddleware.js   # RBAC authorization
│   │   └── errorMiddleware.js  # Centralized error handling
│   ├── models/
│   │   ├── User.js            # User accounts (Patient/Doctor)
│   │   ├── OTP.js             # One-time password verification
│   │   ├── Appointment.js     # Appointment bookings
│   │   ├── Prescription.js    # Medical prescriptions
│   │   ├── PatientRecord.js   # Electronic Medical Records (EMR)
│   │   └── Bill.js            # Billing & invoices
│   ├── routes/
│   │   ├── authRoutes.js          # /api/auth/*
│   │   ├── appointmentRoutes.js   # /api/doctors/*, /api/appointments/*
│   │   ├── userRoutes.js          # /api/patients/*
│   │   ├── prescriptionRoutes.js  # /api/prescriptions/*
│   │   └── billingRoutes.js       # /api/bills/*
│   ├── services/
│   │   ├── emailService.js    # Brevo: sendOTP, sendResetLink
│   │   └── aiService.js       # Groq: AI prescription suggestions
│   ├── utils/
│   │   ├── generateToken.js   # JWT token generation & verification
│   │   └── validators.js      # Password validation, OTP generation, helpers
│   ├── app.js                 # Express app configuration
│   └── server.js              # Server entry point
├── .env.example               # Environment variable template
├── .gitignore                 # Git ignore rules
├── package.json               # Dependencies & scripts
└── README.md                  # This file
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB Atlas account (free tier works)
- Brevo (Sendinblue) account for emails
- Groq API key for AI features

### Installation

```bash
# 1. Navigate to project directory
cd clinicflow-backend

# 2. Install dependencies
npm install

# 3. Create environment file
cp .env.example .env

# 4. Edit .env with your credentials
# (See Environment Variables section below)

# 5. Start development server
npm run dev

# Or start production server
npm start
```

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 5000) |
| `MONGO_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Secret key for signing access tokens |
| `JWT_REFRESH_SECRET` | Yes | Secret key for signing refresh tokens |
| `BREVO_API_KEY` | Yes | Brevo (Sendinblue) API v3 key |
| `BREVO_SENDER_EMAIL` | Yes | Verified sender email in Brevo |
| `GROQ_API_KEY` | Yes | Groq Cloud API key |
| `CLIENT_URL` | No | Frontend URL for CORS & reset links |

---

## API Documentation

### Authentication Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/signup` | Public | Register account + send OTP |
| POST | `/api/auth/verify-otp` | Public | Verify email with OTP code |
| POST | `/api/auth/resend-otp` | Public | Resend verification OTP |
| POST | `/api/auth/login` | Public | Login, receive JWT token |
| POST | `/api/auth/forgot-password` | Public | Request password reset link |
| POST | `/api/auth/reset-password` | Public | Reset password with token |
| GET | `/api/auth/me` | Private | Get current user info |

**Signup Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "role": "PATIENT"
}
```

**Login Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": "...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "PATIENT"
  },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

### Appointment Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/doctors` | Private | List all doctors |
| GET | `/api/doctors/:id/slots` | Private | Get available slots for date |
| POST | `/api/appointments` | Patient | Book appointment |
| GET | `/api/appointments` | Private | My appointments |
| GET | `/api/appointments/all` | Doctor | All appointments |
| PATCH | `/api/appointments/:id/status` | Private | Update status |
| DELETE | `/api/appointments/:id` | Private | Cancel appointment |

**Book Appointment Body:**
```json
{
  "doctorId": "...",
  "date": "2024-01-15",
  "slot": "09:30",
  "reason": "Annual checkup"
}
```

### Prescription Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/prescriptions` | Doctor | Create prescription |
| GET | `/api/prescriptions` | Private | List prescriptions |
| GET | `/api/prescriptions/:id` | Private | Get single prescription |
| POST | `/api/prescriptions/ai-suggest` | Doctor | AI medicine suggestions |

**Create Prescription Body (with AI):**
```json
{
  "patientName": "Jane Smith",
  "diagnosis": "Hypertension",
  "useAI": true,
  "notes": "Follow up in 2 weeks"
}
```

**Create Prescription Body (manual):**
```json
{
  "patientName": "Jane Smith",
  "diagnosis": "Hypertension",
  "medicines": [
    {
      "name": "Lisinopril",
      "dosage": "10mg",
      "frequency": "Once daily",
      "duration": "30 days"
    }
  ],
  "notes": "Take in the morning"
}
```

### Patient / EMR Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/patients` | Doctor | List all patients |
| GET | `/api/patients/:id` | Doctor | Patient details + EMR |
| POST | `/api/patients/:id/emr` | Doctor | Create/update EMR |
| GET | `/api/patients/my-records` | Patient | My medical records |

**Create EMR Body:**
```json
{
  "name": "Jane Smith",
  "age": 45,
  "gender": "Female",
  "historyEntry": {
    "diagnosis": "Type 2 Diabetes",
    "treatment": "Metformin 500mg twice daily",
    "notes": "Monitor blood glucose levels"
  }
}
```

### Billing Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/bills` | Doctor | Create bill |
| GET | `/api/bills` | Private | List bills |
| GET | `/api/bills/:id` | Private | Get single bill |

**Create Bill Body:**
```json
{
  "patientName": "Jane Smith",
  "patientId": "...",
  "items": [
    { "label": "Consultation", "amount": 150.00 },
    { "label": "Blood Test", "amount": 75.50 }
  ],
  "insurance": true,
  "insuranceCoverage": 80
}
```

---

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

The token is obtained from the login response and is valid for 15 minutes.

---

## Role-Based Access Control

| Role | Permissions |
|------|-------------|
| **PATIENT** | Book appointments, view own prescriptions, view own bills, view own EMR, cancel own appointments |
| **DOCTOR** | Manage all appointments, create prescriptions, access all patient EMRs, create bills, view all patients |

Protected routes return `403 Forbidden` for unauthorized role access.

---

## Password Security

Passwords must meet the following requirements:
- Minimum 8 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one digit (0-9)
- At least one special character (!@#$%^&* etc.)

Passwords are hashed with bcrypt (12 salt rounds) before storage.

---

## Error Response Format

All errors follow a consistent format:

```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

Validation errors include a detailed `errors` array:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": ["Name is required", "Email format is invalid"]
}
```

---

## Response Format

**Success:**
```json
{
  "success": true,
  "data": { ... },
  "count": 10
}
```

---

## AI Integration (Groq)

The prescription system integrates with Groq AI to suggest medicines based on diagnosis. When `useAI: true` is passed in the prescription creation request, the system:

1. Sends the diagnosis to Groq's LLM (Llama 3.8B)
2. Receives structured medicine suggestions with dosage, frequency, and duration
3. Returns suggestions for doctor review before saving

**AI Disclaimer:** All AI-generated suggestions include a mandatory disclaimer that they should be reviewed by a licensed physician.

---

## Email Integration (Brevo)

Transactional emails sent via Brevo API:

| Email Type | Trigger | Content |
|-----------|---------|---------|
| OTP Verification | Account signup | 6-digit code, 5-minute expiry |
| Password Reset | Forgot password request | Secure reset link, 15-minute expiry |

---

## Database Indexes

The following indexes are configured for optimal query performance:

| Collection | Index | Purpose |
|-----------|-------|---------|
| users | `email: 1` | Fast login lookups |
| otps | `email: 1` | OTP verification |
| otps | `expiresAt: 1` (TTL) | Auto-cleanup expired OTPs |
| appointments | `doctorId: 1, date: 1, slot: 1` (unique) | Prevent double-booking |
| appointments | `doctorId: 1` | Doctor schedule queries |
| appointments | `patientId: 1` | Patient appointment queries |
| prescriptions | `doctorId: 1, createdAt: -1` | Doctor prescription lists |
| patientrecords | `patientId: 1` (unique) | EMR lookups |
| bills | `patientId: 1` | Patient bill queries |

---

## Security Features

- JWT tokens with 15-minute expiry
- Passwords hashed with bcrypt (12 rounds)
- CORS configured for specific origins
- Rate-limiting ready (add `express-rate-limit` middleware)
- No sensitive data in JWT payload
- Secure password reset tokens (JWT with short expiry)
- Input validation on all endpoints
- MongoDB injection protection via Mongoose

---

## License

ISC
