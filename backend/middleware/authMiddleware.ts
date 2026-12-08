import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/db.ts';
import { type IUser, type UserRole } from '../types.ts';

const EPHEMERAL_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export function getJwtSecret(): string {
  return process.env.JWT_SECRET?.trim() || EPHEMERAL_JWT_SECRET;
}

export interface AuthenticatedRequest extends Request {
  user?: IUser;
  authSource?: 'bearer' | 'cookie';
}

export function signAuthToken(user: IUser): string {
  return jwt.sign(
    {
      sub: user._id,
      role: user.role,
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie('campus_token', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie('campus_token', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  });
}

export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token = '';
    let source: 'bearer' | 'cookie' | undefined;

    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
      source = 'bearer';
    } else if (typeof req.cookies?.campus_token === 'string' && req.cookies.campus_token) {
      token = req.cookies.campus_token;
      source = 'cookie';
    }

    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }

    // CSRF defense when relying on HttpOnly cookies for state-changing methods
    if (
      source === 'cookie' &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())
    ) {
      const origin = req.headers.origin;
      const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
      const requestedWith = req.headers['x-requested-with'];
      const originHost = origin ? (() => {
        try {
          return new URL(origin).host;
        } catch {
          return '';
        }
      })() : '';

      if (requestedWith !== 'XMLHttpRequest' && (!originHost || originHost !== host)) {
        res.status(403).json({ error: 'Cross-site request blocked.' });
        return;
      }
    }

    const decoded = jwt.verify(token, getJwtSecret()) as { sub?: string };
    if (!decoded?.sub || typeof decoded.sub !== 'string') {
      res.status(401).json({ error: 'Invalid session token.' });
      return;
    }

    const user = await db.users.findById(decoded.sub);
    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Account not found or suspended.' });
      return;
    }

    req.user = user;
    req.authSource = source;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}
