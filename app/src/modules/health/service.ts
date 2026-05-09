import { getPool } from '../../db/client';

export async function checkDatabase(): Promise<void> {
  const client = await getPool().connect();
  client.release();
}
