import crypto from 'node:crypto';
import { cookies } from 'next/headers';

// Auth del panel admin: password unica (env ADMIN_PASSWORD) + cookie firmada (HMAC).
// Simple y segura para un unico duenio. Las cuentas de CLIENTE (etapa 3) van por Supabase Auth, aparte.
export const ADMIN_COOKIE = 'kc_admin';
export const ADMIN_MAX_AGE = 60 * 60 * 24 * 14; // 14 dias

const SECRET = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || '';

export function adminConfigured(): boolean {
  return !!process.env.ADMIN_PASSWORD;
}

export function checkPassword(pw: string): boolean {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real || !pw) return false;
  const a = Buffer.from(pw);
  const b = Buffer.from(real);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function makeToken(): string {
  const exp = Date.now() + ADMIN_MAX_AGE * 1000;
  const payload = `admin.${exp}`;
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyToken(token?: string | null): boolean {
  if (!token || !SECRET) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [, expStr, sig] = parts;
  const payload = `admin.${expStr}`;
  const expect = crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
  if (sig.length !== expect.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return false;
  const exp = Number(expStr);
  return !!exp && Date.now() <= exp;
}

// Lee la cookie de la request (server components / route handlers) y valida.
export function isAdmin(): boolean {
  return verifyToken(cookies().get(ADMIN_COOKIE)?.value);
}
