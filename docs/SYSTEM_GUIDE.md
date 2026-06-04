# FEMS System Guide

> **Updated architecture:** This project now uses **auth**, **extinguisher**, and **report** services only. For current setup, see [README.md](../README.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [DATABASE_DESIGN.md](./DATABASE_DESIGN.md), and [API_SWAGGER.md](./API_SWAGGER.md).

## What the system does

FEMS manages fire extinguishers, inspection scheduling, maintenance logging, and operational reports.

## Roles

| Role | Purpose |
|------|---------|
| **Admin** | Users, extinguishers, assignments, reports |
| **Inspector** | Inspections, maintenance logs, reports |
| **User** | View assigned extinguishers, schedule inspections |

## Services (ports)

| Service | Port | Database |
|---------|------|----------|
| API Gateway | 3000 | — |
| auth-service | 3001 | `auth_database` |
| extinguisher-service | 3003 | `extinguishers_database` |
| report-service | 3007 | — |

## Typical flows

1. **Register** — choose User or Inspector; verify email (dev preview link until Gmail SMTP is set in `services/auth-service/.env`). Test with `npm run test:smtp -- your@gmail.com`.
2. **Login** — choose role that matches the account; receive JWT + refresh token.
3. **Admin** registers extinguishers and assigns them to users.
4. **Users** schedule inspections; **inspectors** complete them and log maintenance.
5. **Reports** aggregate live data from extinguisher-service.

## Local setup

```bash
psql -U postgres -f scripts/init-databases.sql
npm run reset-databases    # optional fresh start
npm run dev:services
npm run create-admin
```
