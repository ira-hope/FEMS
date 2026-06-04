# Architecture

## Overview

FEMS (Fire Extinguisher Management System) is a **modular monorepo**: a React single-page app talks to one API gateway, which proxies requests to three domain microservices. Each service owns its data and business rules.

```mermaid
flowchart TB
  subgraph client [Client]
    Browser["React SPA :5173"]
  end

  subgraph gateway [API Layer]
    GW["API Gateway :3000<br/>Proxy + merged Swagger"]
  end

  subgraph services [Microservices]
    Auth["auth-service :3001"]
    Ext["extinguisher-service :3003"]
    Rep["report-service :3007"]
  end

  subgraph databases [PostgreSQL]
    AuthDB[("auth_database")]
    ExtDB[("extinguishers_database")]
  end

  Browser -->|HTTPS /api/*| GW
  GW --> Auth
  GW --> Ext
  GW --> Rep
  Auth --> AuthDB
  Ext --> ExtDB
  Rep -->|HTTP internal| Ext
```

## Why this layout?

| Decision | Reason |
|----------|--------|
| **API Gateway** | Single URL for the frontend; CORS, routing, and unified API docs |
| **Separate auth service** | Users and JWT live in one place; other services validate tokens only |
| **Separate extinguisher service** | Core domain: inventory, inspections, maintenance |
| **Report service** | Heavy exports and aggregations without slowing CRUD APIs |
| **Two databases** | Each service owns its schema; no shared DB coupling |

## Request flow

```mermaid
sequenceDiagram
  participant U as User browser
  participant G as API Gateway
  participant A as auth-service
  participant E as extinguisher-service

  U->>G: POST /api/auth/login
  G->>A: forward
  A-->>G: JWT + refresh token
  G-->>U: tokens

  U->>G: GET /api/extinguishers/mine + Authorization
  G->>E: forward with JWT
  E->>E: validate JWT, filter by assignedUserId
  E-->>G: assigned extinguishers
  G-->>U: JSON
```

1. Browser sends all API calls to `http://localhost:3000/api/...`
2. Gateway matches path prefix and proxies to the correct service
3. Services use `@fems/shared` guards to validate JWT and roles
4. Report service calls extinguisher internal endpoints for live data

## Services

| Service | Port | Responsibility |
|---------|------|----------------|
| **api-gateway** | 3000 | Reverse proxy, health check, merged OpenAPI/Swagger |
| **auth-service** | 3001 | Registration, login, JWT, profiles, email (SMTP) |
| **extinguisher-service** | 3003 | Extinguishers, inspections, maintenance |
| **report-service** | 3007 | Dashboard KPIs and PDF/XLSX/CSV exports |

## Frontend

| Layer | Location | Role |
|-------|----------|------|
| Pages | `frontend/src/pages/` | Role-specific screens (admin, inspector, user) |
| Services | `frontend/src/services/` | HTTP clients for each API group |
| Redux | `frontend/src/store/slices/` | Auth and extinguisher state |
| Routes | `frontend/src/routes/` | Protected and role-gated navigation |

The SPA never calls microservices directly — only the gateway.

## Authentication & authorization

```mermaid
flowchart LR
  Login["POST /auth/login"] --> JWT["Access JWT"]
  JWT --> Guard["JwtAuthGuard"]
  Guard --> Roles["RolesGuard"]
  Roles --> Handler["Controller handler"]
```

- **Access token**: short-lived JWT in `Authorization: Bearer` header
- **Refresh token**: stored server-side; rotated via `POST /auth/refresh`
- **Roles**: `admin`, `inspector`, `user` — enforced per route with `@Roles()`
- Login requires the selected role to match the account (except new signups pick user/inspector)

## Shared package

`packages/shared` (`@fems/shared`) provides:

- JWT strategy, guards, role enum
- Pagination DTO and helper
- TypeORM config helper
- Service bootstrap (validation, Swagger, CORS, helmet)
- HTTP exception filter and logging interceptor

## Internal service communication

Service-to-service calls use `X-Service-Key` header (not exposed in public Swagger). Examples:

- report-service → extinguisher internal APIs for report data
- auth internal invite endpoint for admin user creation

## Deployment topology (logical)

```mermaid
flowchart LR
  subgraph prod [Production]
    Nginx["Reverse proxy / TLS"]
    GW2["API Gateway"]
    Auth2["auth-service"]
    Ext2["extinguisher-service"]
    Rep2["report-service"]
    PG[("PostgreSQL")]
  end

  Nginx --> GW2
  GW2 --> Auth2
  GW2 --> Ext2
  GW2 --> Rep2
  Auth2 --> PG
  Ext2 --> PG
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for environment variables and run commands.

## Removed (legacy)

These are no longer in the repo: customer-service, notification-service, renewal-service, compliance-service. Run `npm run reset-databases` to drop legacy local databases if they still exist.
