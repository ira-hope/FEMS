# Database Design

FEMS uses **two PostgreSQL databases** — one per stateful microservice. There are no cross-database foreign keys; services link records by UUID (e.g. `assigned_user_id` references a user in `auth_database`).

## High-level model

```mermaid
erDiagram
  users ||--o{ refresh_tokens : has
  users ||--o{ audit_logs : triggers

  fire_extinguishers ||--o{ inspections : scheduled_for
  fire_extinguishers ||--o{ maintenance_logs : serviced

  inspections ||--o| maintenance_logs : may_link

  users {
    uuid id PK
    varchar first_name
    varchar last_name
    varchar email UK
    varchar password
    enum role
    boolean email_verified
  }

  refresh_tokens {
    uuid id PK
    uuid user_id FK
    varchar token_hash
    timestamptz expires_at
  }

  audit_logs {
    uuid id PK
    uuid user_id
    varchar action
    jsonb metadata
  }

  fire_extinguishers {
    uuid id PK
    varchar serial_number UK
    varchar location
    enum type
    enum size
    date installation_date
    date expiry_date
    enum status
    uuid assigned_user_id
  }

  inspections {
    uuid id PK
    uuid extinguisher_id FK
    uuid scheduled_by_user_id
    uuid assigned_inspector_id
    timestamptz scheduled_at
    enum status
    text notes
  }

  maintenance_logs {
    uuid id PK
    uuid extinguisher_id FK
    uuid inspector_id
    uuid inspection_id
    text action_taken
    date action_date
    text conditions_noted
  }
```

## Databases

| Database | Service | Purpose |
|----------|---------|---------|
| `auth_database` | auth-service | Users, sessions, audit |
| `extinguishers_database` | extinguisher-service | Inventory, inspections, maintenance |

## auth_database

Owned entirely by **auth-service**. TypeORM entities in `services/auth-service/src/entities/`.

### users

Stores every account that can sign in.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| first_name, last_name | varchar(100) | Display name parts |
| full_name | varchar(200) | Legacy column; synced from first + last |
| email | varchar(255) | Unique login identifier |
| password | varchar(255) | bcrypt hash (not selected by default) |
| role | enum | `admin`, `inspector`, `user` |
| email_verified | boolean | Must be true before login |
| account_setup_required | boolean | Admin-invited users pending setup |
| email_verification_token | varchar(64) | One-time verify link |
| email_verification_expires | timestamptz | Token expiry |
| password_reset_token | varchar(64) | Forgot-password flow |
| password_reset_expires | timestamptz | Reset token expiry |
| created_at, updated_at | timestamptz | Audit timestamps |

**Relationships**: one user has many `refresh_tokens`. Admins are created via `npm run create-admin`, not registration.

### refresh_tokens

Long-lived session tokens for JWT rotation.

| Column | Notes |
|--------|-------|
| user_id | FK → users.id |
| token_hash | Hashed refresh token |
| expires_at | When token becomes invalid |

Logout revokes the matching refresh token.

### audit_logs

Security and admin action trail (login events, role changes, etc.).

## extinguishers_database

Owned by **extinguisher-service**. Entities in `services/extinguisher-service/src/**/entities/`.

### fire_extinguishers

Central inventory record for each physical extinguisher.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| serial_number | varchar | Unique asset ID |
| location | varchar | Building / floor / room |
| type | enum | WATER, CO2, FOAM, DRY_CHEMICAL |
| size | enum | 2.5_LBS, 5_LBS, 9_LBS, 10_LBS, 20_LBS |
| installation_date | date | When installed |
| expiry_date | date | When certification expires |
| status | enum | ACTIVE, EXPIRING_SOON, EXPIRED, NEEDS_INSPECTION, OUT_OF_SERVICE |
| assigned_user_id | uuid | Nullable — logical link to auth user |

**Status logic**: computed from `expiry_date` on save and by a daily cron job. Admins register units; users only see rows where `assigned_user_id` matches their JWT `sub`.

### inspections

Scheduled safety checks on an extinguisher.

| Column | Notes |
|--------|-------|
| extinguisher_id | Which unit to inspect |
| scheduled_by_user_id | User who created the request |
| assigned_inspector_id | Required inspector notified; only they see the visit |
| scheduled_at | When inspection should happen |
| status | SCHEDULED, COMPLETED, CANCELLED |
| notes | Free text |

Users schedule from assigned extinguishers; inspectors complete or admins manage all.

### maintenance_logs

Work performed by an inspector after or outside an inspection.

| Column | Notes |
|--------|-------|
| extinguisher_id | Unit serviced |
| inspector_id | Who performed work (auth user UUID) |
| inspection_id | Optional link to an inspection |
| action_taken | Description of work |
| action_date | When work was done |
| conditions_noted | Observed condition |

## Cross-service references

```mermaid
flowchart LR
  subgraph authDB [auth_database]
    U[users]
  end

  subgraph extDB [extinguishers_database]
    FE[fire_extinguishers]
    IN[inspections]
    ML[maintenance_logs]
  end

  U -.->|assigned_user_id| FE
  U -.->|scheduled_by_user_id| IN
  U -.->|assigned_inspector_id| IN
  U -.->|inspector_id| ML
```

Dashed lines are **logical** references only — no DB-level FK across services. Application code stores UUIDs and trusts JWT identity.

## Schema management

- **Development**: TypeORM `synchronize: true` creates/updates tables on service start
- **Production**: use migrations (recommended before go-live)
- **Initial setup**:

```bash
psql -U postgres -f scripts/init-databases.sql
npm run reset-databases   # dev: wipe and recreate both DBs
```

## Data lifecycle examples

1. **Admin registers extinguisher** → row in `fire_extinguishers`, `assigned_user_id = null`
2. **Admin assigns to user** → `assigned_user_id` set to user UUID
3. **User schedules inspection** → row in `inspections` with `scheduled_by_user_id`
4. **Inspector completes** → inspection `status = COMPLETED`; may add `maintenance_logs`
5. **Daily cron** → updates extinguisher `status` from expiry dates

See [ARCHITECTURE.md](./ARCHITECTURE.md) for how services connect to these databases.
