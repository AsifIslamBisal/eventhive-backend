import { Pool } from 'pg';

import { env } from './env';

export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: env.dbPoolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('connect', () => {
  console.log('PostgreSQL client connected');
});

pool.on('error', (error: Error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

export async function testDbConnection(): Promise<void> {
  const client = await pool.connect();

  try {
    const result = await client.query<{ now: Date }>('SELECT NOW() AS now');
    console.log('Database connection successful:', result.rows[0]?.now.toISOString());
  } finally {
    client.release();
  }
}
