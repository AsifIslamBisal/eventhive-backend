import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';

import { pool } from '../../config/db';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import type { LoginInput, SignupInput } from './auth.validation';

const SALT_ROUNDS = 10;

type Role = 'attendee' | 'organizer';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  created_at: Date;
  updated_at: Date;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface LoginResult {
  token: string;
  user: AuthUser;
}

export async function signup(input: SignupInput): Promise<SafeUser> {
  const email = input.email.trim().toLowerCase();

  const existing = await pool.query<{ id: number }>(
    'SELECT id FROM users WHERE email = $1',
    [email],
  );

  if (existing.rowCount !== null && existing.rowCount > 0) {
    throw new AppError(409, 'Email already registered');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const result = await pool.query<SafeUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [input.name, email, passwordHash, input.role ?? 'attendee'],
  );

  const user = result.rows[0];

  if (!user) {
    throw new AppError(500, 'Failed to create user');
  }

  return user;
}

export async function login(input: LoginInput): Promise<LoginResult> {
  const email = input.email.trim().toLowerCase();

  const result = await pool.query<UserRow>(
    'SELECT id, name, email, password, role FROM users WHERE email = $1',
    [email],
  );

  const user = result.rows[0];

  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password);

  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  const signOptions: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };

  const token = jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, signOptions);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
