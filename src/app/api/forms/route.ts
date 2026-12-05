import { NextResponse } from 'next/server';
import { saveRequest } from '@/lib/store/requests';

export const dynamic = 'force-dynamic';

const TYPES = ['arrepentimiento', 'queja', 'contacto'];

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!b) return NextResponse.json({ error: 'solicitud inválida' }, { status: 400 });
  if (b.website) return NextResponse.json({ ok: true }); // honeypot anti-bot
  const type = TYPES.includes(b.type) ? b.type : 'contacto';
  if (!String(b.name || '').trim() || !String(b.contact || '').trim()) {
    return NextResponse.json({ error: 'Completá tu nombre y un medio de contacto.' }, { status: 400 });
  }
  const ok = await saveRequest(type, b);
  if (!ok) return NextResponse.json({ error: 'No se pudo registrar la solicitud. Probá de nuevo más tarde.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
