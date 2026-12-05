import { NextResponse } from 'next/server';
import { createOrder, type CreatedOrder } from '@/lib/store/orders';
import { getServerUser } from '@/lib/supabase/auth';
import { createPreference, mpEnabled } from '@/lib/pay/mercadopago';
import { money } from '@/lib/format';

export const dynamic = 'force-dynamic';

function waUrl(order: CreatedOrder): string {
  const num = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  if (!num) return '';
  const items = order.lines
    .map((l) => `• ${l.qty}× ${l.product.name} — ${money(l.product.price * l.qty)}`)
    .join('\n');
  const parts = [
    `¡Hola! Quiero confirmar mi pedido *#${order.id}* en Kingcell:`,
    '',
    items,
    '',
    `Subtotal: ${money(order.subtotal)}`,
    order.discount > 0 ? `Descuento: -${money(order.discount)}` : '',
    order.shippingCost > 0 ? `Envío: ${money(order.shippingCost)}` : '',
    `*Total: ${money(order.total)}*`,
  ].filter(Boolean);
  return `https://wa.me/${num}?text=${encodeURIComponent(parts.join('\n'))}`;
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const customer = b?.customer || {};
  const shipSel = String(b?.shipSel || 'retiro');

  // Validación mínima.
  if (!String(customer.name || '').trim()) return NextResponse.json({ error: 'Ingresá tu nombre' }, { status: 400 });
  if (!String(customer.phone || '').trim() && !String(customer.email || '').trim())
    return NextResponse.json({ error: 'Dejá un teléfono o email de contacto' }, { status: 400 });
  // La dirección es obligatoria para envío por zona propia. Para Mercado Envíos (me) la carga el comprador en MP.
  if (shipSel !== 'retiro' && shipSel !== 'me' && (!String(b?.shipping?.street || '').trim() || !String(b?.shipping?.city || '').trim()))
    return NextResponse.json({ error: 'Completá la dirección de envío' }, { status: 400 });

  const user = await getServerUser();
  const res = await createOrder({
    items: Array.isArray(b?.items) ? b.items : [],
    couponCode: String(b?.couponCode || ''),
    payment: String(b?.payment || 'whatsapp'),
    shipSel,
    customer: { name: customer.name, email: customer.email, phone: customer.phone },
    shipping: b?.shipping || {},
    userId: user?.id || null,
  });
  if (!res.ok || !res.order) return NextResponse.json({ error: res.error || 'No se pudo crear el pedido' }, { status: 400 });

  const o = res.order;

  // Mercado Pago: crea la preferencia y redirige al checkout.
  if (o.payment === 'mercadopago' && mpEnabled()) {
    const base = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    const goods = Math.max(0, o.total - o.shippingCost); // productos (subtotal - descuento); el envío va aparte
    const pref = await createPreference({
      orderId: o.id,
      goods,
      shipCost: res.me2 ? 0 : o.shippingCost, // envío propio fijo -> shipments not_specified
      title: `Pedido #${o.id} · Kingcell`,
      base,
      email: String(customer.email || '') || undefined,
      me2: res.me2, // Mercado Envíos: MP calcula el costo del envío
    });
    if (pref.ok && pref.url) return NextResponse.json({ id: o.id, total: o.total, payment: o.payment, next: 'redirect', url: pref.url });
    // Si MP falla, el pedido ya quedó registrado -> cae a confirmación (lo contactan).
    return NextResponse.json({ id: o.id, total: o.total, payment: o.payment, next: 'confirm' });
  }

  const wa = o.payment === 'whatsapp' ? waUrl(o) : '';
  const next = o.payment === 'whatsapp' && wa ? 'whatsapp' : 'confirm';
  return NextResponse.json({ id: o.id, total: o.total, payment: o.payment, next, whatsappUrl: wa });
}
