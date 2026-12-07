import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { pool } from './db';

async function runMigration(): Promise<void> {
  const migrationPath = path.join(
    __dirname,
    '..',
    '..',
    'db',
    'migrations',
    '001_create_tables.sql',
  );

  const sql = await readFile(migrationPath, 'utf8');

  await pool.query(sql);

  console.log('Migration applied successfully: 001_create_tables.sql');
}

async function main(): Promise<void> {
  try {
    await runMigration();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Migration failed:', message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

void main();
