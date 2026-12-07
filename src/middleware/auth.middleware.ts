import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

import { env } from '../config/env';
import { AppError } from '../utils/AppError';

interface JwtPayload {
  id: number;
  role: 'attendee' | 'organizer';
}

function extractToken(req: Request): string | undefined {
  const header = req.headers.authorization;

  if (!header) {
    return undefined;
  }

  const token = header.startsWith('Bearer ')
    ? header.slice('Bearer '.length).trim()
    : header.trim();

  return token.length > 0 ? token : undefined;
}

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const token = extractToken(req);

  if (!token) {
    next(new AppError(401, 'Authentication required'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.id !== 'number' ||
      (decoded.role !== 'attendee' && decoded.role !== 'organizer')
    ) {
      throw new Error('Invalid token payload');
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
  }
}

export function requireOrganizer(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    next(new AppError(401, 'Authentication required'));
    return;
  }

  if (req.user.role !== 'organizer') {
    next(new AppError(403, 'Organizer access required'));
    return;
  }

  next();
}
