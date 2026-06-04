/**
 * Drop and recreate FEMS databases (auth + extinguishers).
 * Usage: npm run reset-databases
 *
 * Stop services first: npm run stop:services
 */
import pg from 'pg';

const connectionString =
  process.env.DATABASE_URL_ADMIN ??
  process.env.PGADMIN_URL ??
  'postgresql://postgres:password@localhost:5432/postgres';

const DATABASES = ['auth_database', 'extinguishers_database'];
const SYSTEM_DATABASES = new Set(['postgres', 'template0', 'template1']);
const ALLOWED_DATABASES = new Set([...SYSTEM_DATABASES, ...DATABASES]);

const { Client } = pg;

async function dropDatabaseIfExists(client, name) {
  const found = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
  if (found.rowCount === 0) return false;

  await client.query(
    `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
    [name],
  );
  await client.query(`DROP DATABASE "${name}"`);
  return true;
}

async function resetDatabase(client, name) {
  await dropDatabaseIfExists(client, name);
  await client.query(`CREATE DATABASE "${name}"`);
  console.log(`  ✓ ${name}`);
}

async function dropUnallowedDatabases(client) {
  const installed = await client.query(
    `SELECT datname FROM pg_database WHERE datistemplate = false ORDER BY datname`,
  );

  for (const row of installed.rows) {
    const db = row.datname;
    if (ALLOWED_DATABASES.has(db)) continue;
    if (await dropDatabaseIfExists(client, db)) {
      console.log(`  ✓ dropped ${db}`);
    }
  }
}

async function main() {
  console.log('Resetting FEMS databases (auth_database, extinguishers_database)...\n');
  const client = new Client({ connectionString });
  await client.connect();

  console.log('Removing databases not used by FEMS...');
  await dropUnallowedDatabases(client);

  console.log('\nRecreating active databases...');
  for (const db of DATABASES) {
    await resetDatabase(client, db);
  }

  const remaining = await client.query(
    `SELECT datname FROM pg_database
     WHERE datistemplate = false
       AND datname NOT IN ('postgres', 'template0', 'template1')
     ORDER BY datname`,
  );
  console.log('\nDatabases on this server:');
  for (const row of remaining.rows) {
    console.log(`  - ${row.datname}`);
  }

  await client.end();
  console.log('\nDone. Next steps:');
  console.log('  1. npm run dev:services     (TypeORM creates tables)');
  console.log('  2. npm run create-admin     (admin account)');
  console.log('  3. Register users in the app (user or inspector)');
}

main().catch((err) => {
  console.error('Reset failed:', err.message);
  console.error('Stop all services first: npm run stop:services');
  process.exit(1);
});
