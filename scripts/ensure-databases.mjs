/**
 * Ensure FEMS PostgreSQL databases exist before services start.
 * Usage: node scripts/ensure-databases.mjs
 */
import pg from 'pg';

const AUTH_URL =
  process.env.AUTH_DATABASE_URL ??
  'postgresql://postgres:password@localhost:5432/auth_database';

const EXTINGUISHER_URL =
  process.env.EXTINGUISHER_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgresql://postgres:password@localhost:5432/extinguishers_database';

const { Client } = pg;

function parseDatabaseName(url) {
  const match = url.match(/\/([^/?]+)(?:\?|$)/);
  return match?.[1];
}

function adminConnectionString(url) {
  return url.replace(/\/([^/?]+)(\?.*)?$/, '/postgres$2');
}

async function ensureDatabaseExists(targetUrl) {
  const dbName = parseDatabaseName(targetUrl);
  if (!dbName) {
    throw new Error(`Could not parse database name from URL: ${targetUrl}`);
  }

  const admin = new Client({ connectionString: adminConnectionString(targetUrl) });
  await admin.connect();
  const found = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (found.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${dbName}"`);
    console.log(`[ensure-databases] Created ${dbName}`);
  } else {
    console.log(`[ensure-databases] OK ${dbName}`);
  }
  await admin.end();
}

async function main() {
  try {
    await ensureDatabaseExists(AUTH_URL);
    await ensureDatabaseExists(EXTINGUISHER_URL);
  } catch (err) {
    console.error('[ensure-databases] Failed:', err.message);
    console.error('  Start PostgreSQL, then check DATABASE_URL in services/*/.env');
    console.error('  Default: postgresql://postgres:password@localhost:5432/<database>');
    process.exit(1);
  }
}

main();
