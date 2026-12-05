// Mercado Pago (Checkout Pro). Crea una preferencia de pago y devuelve la URL de checkout.
// MP_ACCESS_TOKEN = access token de PRODUCCION de la cuenta MP del cliente (server-only).
// Degrada: sin token, mpEnabled() = false y el checkout no ofrece MP.

const MP_API = 'https://api.mercadopago.com';

export function mpEnabled(): boolean {
  return !!process.env.MP_ACCESS_TOKEN;
}

export type MpItem = { title: string; quantity: number; unit_price: number };

export async function createPreference(opts: {
  orderId: number;
  total: number;
  title: string;
  base: string;
  email?: string;
}): Promise<{ ok: boolean; url?: string; error?: string }> {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return { ok: false, error: 'Mercado Pago no está configurado' };

  const base = opts.base.replace(/\/$/, '');
  const isHttps = base.startsWith('https://');
  // Un solo ítem por el total autoritativo (ya incluye descuento + envío). El cliente ya vio el detalle.
  const body: Record<string, unknown> = {
    items: [
      {
        id: `order-${opts.orderId}`,
        title: opts.title.slice(0, 250),
        quantity: 1,
        currency_id: 'ARS',
        unit_price: Math.round(opts.total),
      },
    ],
    external_reference: String(opts.orderId),
    payer: opts.email ? { email: opts.email } : undefined,
    back_urls: {
      success: `${base}/pago/retorno`,
      failure: `${base}/pago/retorno`,
      pending: `${base}/pago/retorno`,
    },
    notification_url: `${base}/api/pay/webhook`,
    statement_descriptor: 'KINGCELL',
  };
  // auto_return solo con https (MP lo rechaza con http/localhost). En local cae al botón "volver".
  if (isHttps) body.auto_return = 'approved';

  try {
    const r = await fetch(`${MP_API}/checkout/preferences`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    if (!r.ok) return { ok: false, error: j?.message || 'No se pudo crear el pago' };
    const url = j.init_point || j.sandbox_init_point;
    if (!url) return { ok: false, error: 'Mercado Pago no devolvió el link de pago' };
    return { ok: true, url };
  } catch {
    return { ok: false, error: 'Error conectando con Mercado Pago' };
  }
}

// Consulta un pago por id y devuelve su estado + el pedido asociado (external_reference).
export async function getPayment(paymentId: string): Promise<{
  status: string;
  orderId: number | null;
} | null> {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return null;
  try {
    const r = await fetch(`${MP_API}/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return null;
    const j = await r.json();
    return { status: String(j.status || ''), orderId: j.external_reference ? Number(j.external_reference) : null };
  } catch {
    return null;
  }
}
