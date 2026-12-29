import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export interface AdminUser {
  name: string;
  email: string;
  role: 'Recruiter Admin';
}

interface TokenPayload {
  email: string;
  name: string;
  role: 'Recruiter Admin';
  exp: number;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function getAdminConfig() {
  return {
    email: (process.env.ADMIN_EMAIL?.trim() || 'admin@talenttap.in').toLowerCase(),
    password: process.env.ADMIN_PASSWORD?.trim() || 'TalentTap@2026',
    name: process.env.ADMIN_NAME?.trim() || 'Priya Subramanian',
    secret: process.env.ADMIN_TOKEN_SECRET?.trim() || 'talenttap-dev-signing-secret-change-in-prod',
  };
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(email: string, password: string): AdminUser | null {
  const config = getAdminConfig();
  const normalizedEmail = email.trim().toLowerCase();
  if (!safeEqual(normalizedEmail, config.email) || !safeEqual(password, config.password)) {
    return null;
  }
  return {
    name: config.name,
    email: config.email,
    role: 'Recruiter Admin',
  };
}

export function signAdminToken(admin: AdminUser): string {
  const config = getAdminConfig();
  const payload: TokenPayload = {
    email: admin.email,
    name: admin.name,
    role: admin.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', config.secret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyAdminToken(token: string): AdminUser | null {
  const config = getAdminConfig();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSignature = crypto
    .createHmac('sha256', config.secret)
    .update(encodedPayload)
    .digest('base64url');

  if (!safeEqual(signature, expectedSignature)) return null;

  try {
    const raw = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as Partial<TokenPayload>;
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.name !== 'string' ||
      parsed.role !== 'Recruiter Admin' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return {
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Admin sign-in is required to access this resource.' });
    return;
  }
  const admin = verifyAdminToken(token);
  if (!admin) {
    res.status(401).json({ error: 'Your admin session has expired. Please sign in again.' });
    return;
  }
  res.locals.admin = admin;
  next();
}
