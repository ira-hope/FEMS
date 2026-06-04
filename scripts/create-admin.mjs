/**
 * Create the first admin user in auth_database.
 * Usage: npm run create-admin
 */
import pg from 'pg';
import bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';

const connectionString =
  process.env.DATABASE_URL ??
  process.env.AUTH_DATABASE_URL ??
  'postgresql://postgres:password@localhost:5432/auth_database';

const email = process.env.ADMIN_EMAIL ?? 'admin@fems.local';
const password = process.env.ADMIN_PASSWORD ?? 'Admin@123';
const firstName = process.env.ADMIN_FIRST_NAME ?? 'System';
const lastName = process.env.ADMIN_LAST_NAME ?? 'Administrator';

const { Client } = pg;

function parseDatabaseName(url) {
  const match = url.match(/\/([^/?]+)(?:\?|$)/);
  return match?.[1] ?? 'auth_database';
}

function adminConnectionString(url) {
  return url.replace(/\/([^/?]+)(\?.*)?$/, '/postgres$2');
}

async function ensureDatabaseExists(url) {
  const dbName = parseDatabaseName(url);
  const admin = new Client({ connectionString: adminConnectionString(url) });
  await admin.connect();
  const found = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (found.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${dbName}"`);
    console.log(`Created database: ${dbName}`);
  }
  await admin.end();
}

async function ensureAuthSchema(client) {
  const tableCheck = await client.query(
    `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users'`,
  );
  if (tableCheck.rowCount > 0) {
    return;
  }

  console.log('Users table not found — start auth-service once to create schema via TypeORM sync.');

  await client.query(`
    DO $$ BEGIN
      CREATE TYPE users_role_enum AS ENUM ('admin', 'inspector', 'user');
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END $$;
  `);

  await client.query(`
    CREATE TABLE users (
      id uuid PRIMARY KEY,
      first_name varchar(100) NOT NULL DEFAULT '',
      last_name varchar(100) NOT NULL DEFAULT '',
      full_name varchar(200),
      email varchar(255) NOT NULL UNIQUE,
      password varchar(255) NOT NULL,
      role users_role_enum NOT NULL DEFAULT 'user',
      email_verified boolean NOT NULL DEFAULT false,
      account_setup_required boolean NOT NULL DEFAULT false,
      email_verification_token varchar(64),
      email_verification_expires timestamptz,
      password_reset_token varchar(64),
      password_reset_expires timestamptz,
      created_at timestamptz NOT NULL DEFAULT NOW(),
      updated_at timestamptz NOT NULL DEFAULT NOW()
    );
  `);
}

async function main() {
  await ensureDatabaseExists(connectionString);

  const client = new Client({ connectionString });
  await client.connect();
  await ensureAuthSchema(client);

  const normalizedEmail = email.toLowerCase();
  const existing = await client.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);

  if (existing.rowCount > 0) {
    await client.query(
      `UPDATE users SET email_verified = true, account_setup_required = false,
       email_verification_token = NULL, email_verification_expires = NULL,
       role = 'admin', first_name = $2, last_name = $3, full_name = $4
       WHERE email = $1`,
      [normalizedEmail, firstName, lastName, `${firstName} ${lastName}`],
    );
    console.log(`Admin already exists (updated): ${email}`);
    await client.end();
    return;
  }

  const hash = await bcrypt.hash(password, 12);
  const id = randomUUID();
  const fullName = `${firstName} ${lastName}`;
  await client.query(
    `INSERT INTO users (id, first_name, last_name, full_name, email, password, role, email_verified,
      account_setup_required, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'admin', true, false, NOW(), NOW())`,
    [id, firstName, lastName, fullName, normalizedEmail, hash],
  );

  await client.end();
  console.log('Admin user created (email pre-verified).');
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
}

main().catch((err) => {
  console.error('Failed to create admin:', err.message);
  process.exit(1);
});
