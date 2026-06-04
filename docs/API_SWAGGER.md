# REST API & Swagger Documentation

FEMS exposes a unified REST API through the **API Gateway** on port **3000**. Interactive Swagger UI is available at:

| URL | Purpose |
|-----|---------|
| http://localhost:3000/api/docs | Swagger UI (merged docs from all services) |
| http://localhost:3000/api/docs-json | OpenAPI 3.0 JSON spec |

Each microservice also serves its own docs while running locally:

| Service | Port | Swagger UI |
|---------|------|------------|
| auth-service | 3001 | http://localhost:3001/api/docs |
| extinguisher-service | 3003 | http://localhost:3003/api/docs |
| report-service | 3007 | http://localhost:3007/api/docs |

The gateway merges specs from all three services at startup. Start services with `npm run dev:services` before opening the gateway docs.

## Authentication

Most endpoints require a JWT bearer token.

1. **Register** (optional): `POST /api/auth/register`
2. **Verify email**: open the link from the verification email (or dev preview URL)
3. **Login**: `POST /api/auth/login` with `{ email, password, role }`
4. Copy `accessToken` from the response
5. In Swagger UI, click **Authorize**, enter `Bearer <accessToken>`, and confirm

Token refresh: `POST /api/auth/refresh` with `{ refreshToken }`.

## API groups

### auth — `/api/auth`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | No | Create user or inspector account |
| GET | `/verify-email?token=` | No | Confirm email after registration |
| POST | `/resend-verification` | No | Resend verification email |
| POST | `/complete-account` | No | Admin-invited users set password |
| POST | `/forgot-password` | No | Request password reset email |
| POST | `/reset-password` | No | Reset password with email token |
| POST | `/login` | No | Login; returns JWT + refresh token |
| POST | `/refresh` | No | Rotate refresh token |
| POST | `/logout` | JWT | Revoke refresh token |

### users — `/api/users`

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/me` | Any | Current user profile |
| PATCH | `/me` | Any | Update profile |
| PATCH | `/me/password` | Any | Change password |
| GET | `/` | admin | Paginated user list |
| PATCH | `/:id/role` | admin | Change user role |

### extinguishers — `/api/extinguishers`

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/` | admin | Register extinguisher |
| GET | `/` | admin, inspector | List all (with filters) |
| GET | `/mine` | user | List assigned extinguishers |
| GET | `/:id` | all | Get one (users: assigned only) |
| PATCH | `/:id` | admin | Update details |
| PATCH | `/:id/assign` | admin | Assign to user `{ userId }` |
| PATCH | `/:id/unassign` | admin | Clear assignment |
| DELETE | `/:id` | admin | Delete permanently |

**Query filters** (list endpoints): `page`, `limit`, `status`, `type`, `assignedUserId`, `unassigned`, `expiryFrom`, `expiryTo`, `search`.

### inspections — `/api/inspections`

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/` | user, admin | Schedule inspection |
| GET | `/` | all | List (scoped by role) |
| GET | `/:id` | all | Get one |
| PATCH | `/:id` | all | Update schedule/notes |
| PATCH | `/:id/complete` | inspector, admin | Mark completed |
| PATCH | `/:id/cancel` | all | Cancel scheduled |

### maintenance — `/api/maintenance`

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/` | inspector, admin | Log maintenance |
| GET | `/` | inspector, admin | List all logs |
| GET | `/extinguisher/:extinguisherId` | all | Logs for one extinguisher |

### reports — `/api/reports`

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/dashboard-summary` | admin, inspector | KPIs for dashboard |
| GET | `/extinguisher-stock?period=day\|month\|year` | admin, inspector | Stock breakdown |
| GET | `/inspection-status` | admin, inspector | Status counts |
| GET | `/expired-extinguishers?format=csv` | admin, inspector | File download |
| GET | `/expiring-soon?format=pdf` | admin, inspector | File download |
| GET | `/maintenance-history?format=xlsx` | admin, inspector | File download |

Export endpoints accept `format`: `pdf`, `xlsx`, or `csv`.

## Response format

- **Success**: JSON body (or file download for reports)
- **Paginated lists**: `{ data: [...], meta: { total, page, limit, totalPages } }`
- **Errors**: `{ statusCode, message }` with appropriate HTTP status

## How Swagger is built

1. Each NestJS service uses `@nestjs/swagger` decorators on controllers and DTOs
2. `bootstrapService()` in `@fems/shared` generates `/api/docs` and `/api/docs-json` per service
3. The API gateway fetches each service spec and merges them via `aggregate-openapi.ts`
4. All client requests go through the gateway at `:3000/api/*`

## Quick test

```bash
npm run dev:services
# Open http://localhost:3000/api/docs
# Try POST /api/auth/login, then Authorize and call GET /api/users/me
```

Or run the scripted smoke test: `npm run test:apis`
