/**
 * Quick check: can we reach extinguishers_database and is data present?
 * Usage: npm run check:extinguisher-db
 *
 * Uses EXTINGUISHER_DATABASE_URL, DATABASE_URL, or the default from services/extinguisher-service/.env.example
 */
import pg from 'pg';

const url =
  process.env.EXTINGUISHER_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgresql://postgres:password@localhost:5432/extinguishers_database';

const { Client } = pg;
const client = new Client({ connectionString: url });

try {
  await client.connect();
  const db = await client.query('SELECT current_database() AS db');
  const table = await client.query(
    `SELECT 1 FROM information_schema.tables
     WHERE table_schema = 'public' AND table_name = 'fire_extinguishers'`,
  );
  let rowCount = 0;
  if (table.rowCount > 0) {
    const count = await client.query('SELECT COUNT(*)::int AS n FROM fire_extinguishers');
    rowCount = count.rows[0].n;
  }

  console.log('Extinguisher database check: OK');
  console.log(`  URL:    ${url.replace(/:([^:@/]+)@/, ':***@')}`);
  console.log(`  DB:     ${db.rows[0].db}`);
  console.log(`  Table:  fire_extinguishers (${table.rowCount > 0 ? 'exists' : 'missing — start npm run dev:services once'})`);
  console.log(`  Rows:   ${rowCount}`);
  if (rowCount === 0) {
    console.log('\n  No extinguishers yet. Create one in the app as admin, then run this again.');
  }
} catch (err) {
  console.error('Extinguisher database check: FAILED');
  console.error(`  URL: ${url.replace(/:([^:@/]+)@/, ':***@')}`);
  console.error(`  ${err.message}`);
  console.error('\n  Fix: start PostgreSQL, run npm run ensure-databases (or npm run reset-databases),');
  console.error('  and match DATABASE_URL in services/extinguisher-service/.env');
  process.exit(1);
} finally {
  await client.end().catch(() => undefined);
}
