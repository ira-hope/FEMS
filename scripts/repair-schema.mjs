/**
 * One-time repair when TypeORM sync fails on old extinguisher rows (missing location column).
 * Prefer: npm run reset-databases (cleanest).
 *
 * Usage: node scripts/repair-schema.mjs
 */
import pg from 'pg';

const extinguisherUrl =
  process.env.EXTINGUISHER_DATABASE_URL ??
  'postgresql://postgres:password@localhost:5432/extinguishers_database';

const { Client } = pg;

async function main() {
  const client = new Client({ connectionString: extinguisherUrl });
  await client.connect();

  const hasTable = await client.query(
    `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'fire_extinguishers'`,
  );
  if (hasTable.rowCount === 0) {
    console.log('No fire_extinguishers table — nothing to repair.');
    await client.end();
    return;
  }

  const hasLocation = await client.query(
    `SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'fire_extinguishers' AND column_name = 'location'`,
  );

  if (hasLocation.rowCount === 0) {
    console.log('Adding location column with default for existing rows...');
    await client.query(`ALTER TABLE fire_extinguishers ADD COLUMN IF NOT EXISTS location varchar(200)`);
    await client.query(`UPDATE fire_extinguishers SET location = 'Unassigned' WHERE location IS NULL`);
    await client.query(`ALTER TABLE fire_extinguishers ALTER COLUMN location SET NOT NULL`);
  }

  console.log('Extinguisher schema repair done. Restart: npm run dev:services');
  await client.end();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
