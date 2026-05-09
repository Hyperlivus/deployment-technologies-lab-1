import { Pool } from 'pg';
import { loadConfig } from '../config';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    const { database: db } = loadConfig();
    pool = new Pool({
      host:     db.host,
      port:     db.port,
      database: db.name,
      user:     db.user,
      password: db.password,
    });
  }
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
