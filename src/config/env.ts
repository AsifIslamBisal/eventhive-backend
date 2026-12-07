import dotenv from 'dotenv';

dotenv.config();

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

const port = Number(process.env.PORT ?? 5000);

if (!Number.isInteger(port) || port <= 0) {
  throw new Error('PORT must be a positive integer');
}

const dbPoolMax = Number(process.env.DB_POOL_MAX ?? 10);

if (!Number.isInteger(dbPoolMax) || dbPoolMax <= 0) {
  throw new Error('DB_POOL_MAX must be a positive integer');
}

export const env = {
  port,
  dbPoolMax,
  databaseUrl: requiredEnv('DATABASE_URL'),
  jwtSecret: requiredEnv('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
} as const;
