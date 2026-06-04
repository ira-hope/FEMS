# Fire Extinguisher Management System (FEMS)

Platform for managing fire extinguisher inventory, inspections, maintenance, and reporting with role-based access.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, TailwindCSS, Redux Toolkit |
| Backend | NestJS 11, TypeORM, PostgreSQL |
| Auth | JWT + refresh tokens, bcrypt, RBAC (`admin`, `inspector`, `user`) |
| Email | Nodemailer in **auth-service** (Ethereal dev / SMTP production) |
| API Docs | Swagger merged at gateway |

## Architecture

```
React Frontend (:5173)
        │
        ▼
API Gateway (:3000)
        │
   ┌────┴────────────┬─────────────┐
   ▼                 ▼             ▼
 Auth            Extinguisher    Report
 :3001           :3003           :3007
   │                 │             │
   └─────────────────┴─────────────┘
              PostgreSQL
         auth_database | extinguishers_database
```

## Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 16+

### 1. Install

```bash
npm install
cd frontend && npm install && cd ..
```

### 2. Databases

```powershell
psql -U postgres -f scripts/init-databases.sql
```

Creates `auth_database` and `extinguishers_database`.

`npm run dev:services` also runs `scripts/ensure-databases.mjs` if those databases are missing.

**Verify extinguisher data is in PostgreSQL:**

```bash
npm run check:extinguisher-db
# or, with service running:
curl http://localhost:3003/api/health
```

Table: `fire_extinguishers` in database `extinguishers_database` (not `auth_database`).

### 3. Environment

Copy examples and set `DATABASE_URL`, `JWT_SECRET`, and email settings in **auth-service**:

```powershell
Copy-Item services\auth-service\.env.example services\auth-service\.env
Copy-Item services\api-gateway\.env.example services\api-gateway\.env
Copy-Item services\extinguisher-service\.env.example services\extinguisher-service\.env
Copy-Item services\report-service\.env.example services\report-service\.env
Copy-Item frontend\.env.example frontend\.env
```

**Email verification (option B):** In `services/auth-service/.env`:

- `EMAIL_MODE=auto` — Ethereal test inbox in development (preview URL on register/login)
- `EMAIL_MODE=smtp` — real SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`)

### 4. Start backend (4 services)

```bash
npm run build:shared
npm run dev:services
```

### 5. Admin user

```bash
npm run create-admin
```

Default: `admin@fems.local` / `Admin@123`

### 6. Frontend

```bash
cd frontend && npm run dev
```

Open http://localhost:5173

## Roles

| Role | Capabilities |
|------|----------------|
| **Admin** | Users, extinguisher CRUD, assign users, reports |
| **Inspector** | View extinguishers, complete inspections, log maintenance, reports |
| **User** | View assigned extinguishers, schedule inspections, profile |

**Sign up:** choose **User** or **Inspector** (admin cannot self-register).  
**Sign in:** choose the role that matches your account (Admin, Inspector, or User). Wrong role shows a clear error.

## Key API Routes

| Area | Examples |
|------|----------|
| Auth | `POST /api/auth/register`, `login`, `forgot-password`, `reset-password` |
| Profile | `GET/PATCH /api/users/me`, `PATCH /api/users/me/password` |
| Extinguishers | `GET/POST/PATCH/DELETE /api/extinguishers` |
| Inspections | `POST/GET /api/inspections`, `PATCH .../complete` |
| Maintenance | `POST/GET /api/maintenance` |
| Reports | `GET /api/reports/dashboard-summary`, `extinguisher-stock`, `inspection-status` |

Full docs: http://localhost:3000/api/docs

## Reset (dev)

```bash
npm run stop:services
npm run reset-databases
npm run dev:services
npm run create-admin
```

## License

Proprietary — Fire Extinguisher Management System
