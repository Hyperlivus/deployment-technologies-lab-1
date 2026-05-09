/**
 * Migration script — run once before starting the app.
 * Creates all required tables and indexes if they do not already exist.
 * Safe to re-run on an already-migrated database.
 *
 * Usage:
 *   node dist/db/migrate.js          (production)
 *   ts-node src/db/migrate.ts        (development)
 */
import { Pool } from 'pg';
import { loadConfig } from '../config';

async function migrate(): Promise<void> {
  const { database: db } = loadConfig();

  const pool = new Pool({
    host:     db.host,
    port:     db.port,
    database: db.name,
    user:     db.user,
    password: db.password,
  });

  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS notes (
        id         SERIAL PRIMARY KEY,
        title      VARCHAR(255) NOT NULL,
        content    TEXT         NOT NULL,
        created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_notes_created_at
        ON notes (created_at DESC)
    `);

    console.log('Migration completed successfully.');
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
