import { Pool } from 'pg';
import { env } from './env';

export const dbPool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,
});

export async function dbHealthCheck(): Promise<void> {
  await dbPool.query('SELECT 1');
}

export async function withTransaction<T>(fn: (client: any) => Promise<T>): Promise<T> {
  const client = await dbPool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
