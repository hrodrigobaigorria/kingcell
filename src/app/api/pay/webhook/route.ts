import { NextResponse } from 'next/server';
import { getPayment } from '@/lib/pay/mercadopago';
import { applyMpPayment } from '@/lib/store/orders';

export const dynamic = 'force-dynamic';

// Webhook de Mercado Pago. MP avisa (payment id); confirmamos el estado contra SU API
// (con nuestro token = autoritativo) y actualizamos el pedido. Siempre 200 (MP reintenta si no).
// ponytail: sin validar firma x-signature; el estado lo confirma getPayment, no el body. Endurecer si hace falta.
async function handle(req: Request) {
  try {
    const url = new URL(req.url);
    const body = (await req.json().catch(() => ({}))) as { type?: string; data?: { id?: string } };
    const type = body?.type || url.searchParams.get('type') || url.searchParams.get('topic');
    const payId = body?.data?.id || url.searchParams.get('data.id') || url.searchParams.get('id');
    if (type === 'payment' && payId) {
      const p = await getPayment(String(payId));
      if (p && p.orderId) await applyMpPayment(p.orderId, p.status, String(payId));
    }
  } catch {
    /* nunca romper el webhook */
  }
  return NextResponse.json({ ok: true });
}

export async function POST(req: Request) {
  return handle(req);
}
export async function GET(req: Request) {
  return handle(req);
}
