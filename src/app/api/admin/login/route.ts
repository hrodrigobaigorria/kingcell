import { NextResponse } from 'next/server';
import { checkPassword, makeToken, adminConfigured, ADMIN_COOKIE, ADMIN_MAX_AGE } from '@/lib/admin/session';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!adminConfigured()) {
    return NextResponse.json({ error: 'El panel admin no esta configurado (falta ADMIN_PASSWORD).' }, { status: 500 });
  }
  const body = (await req.json().catch(() => ({}))) as { password?: string };
  if (!checkPassword(String(body.password || ''))) {
    return NextResponse.json({ error: 'Contraseña incorrecta.' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, makeToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ADMIN_MAX_AGE,
  });
  return res;
}
