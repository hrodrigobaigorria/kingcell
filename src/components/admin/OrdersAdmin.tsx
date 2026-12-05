'use client';

import { useState } from 'react';
import { money } from '@/lib/format';
import type { AdminOrder } from '@/lib/admin/orders';
import s from '@/app/admin/admin.module.css';

const STATUSES = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'];
const PAY_LABEL: Record<string, string> = {
  whatsapp: 'WhatsApp',
  transferencia: 'Transferencia',
  mercadopago: 'Mercado Pago',
};

const lbl: React.CSSProperties = { color: 'var(--ink3)', fontSize: 12 };
const val: React.CSSProperties = { color: 'var(--ink)', fontSize: 13.5, fontWeight: 600 };

export default function OrdersAdmin({ initial }: { initial: AdminOrder[] }) {
  const [orders, setOrders] = useState(initial);

  async function changeStatus(id: number, status: string) {
    const prev = orders;
    setOrders((os) => os.map((o) => (o.id === id ? { ...o, status } : o)));
    const r = await fetch(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status }),
    }).catch(() => null);
    if (!r || !r.ok) setOrders(prev);
  }

  if (!orders.length) {
    return (
      <div className={s.card}>
        <div className={s.empty}>
          Todavía no hay pedidos. Los pedidos que entren por el checkout de la tienda van a aparecer acá.
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {orders.map((o) => {
        const sh = o.shipping as { label?: string; selection?: string; street?: string; city?: string; province?: string; zip?: string; notes?: string };
        const method = sh?.label || (sh?.selection === 'retiro' ? 'Retiro en el local' : 'Envío');
        const addr = [sh?.street, sh?.city, sh?.province, sh?.zip].filter(Boolean).join(', ');
        return (
          <div key={o.id} className={s.card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <b style={{ fontSize: 16 }}>Pedido #{o.id}</b>
                <span style={{ ...lbl }}>{new Date(o.created_at).toLocaleString('es-AR')}</span>
                <span className={s.badge}>{PAY_LABEL[o.payment_method] || o.payment_method || '—'}</span>
              </div>
              <select
                className={s.select}
                value={o.status}
                onChange={(e) => changeStatus(o.id, e.target.value)}
                style={{ maxWidth: 160 }}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>{st[0].toUpperCase() + st.slice(1)}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 12 }}>
              <div>
                <div style={lbl}>Cliente</div>
                <div style={val}>{o.customer_name || '—'}</div>
                <div style={{ ...lbl, marginTop: 2 }}>{[o.customer_phone, o.customer_email].filter(Boolean).join(' · ')}</div>
              </div>
              <div>
                <div style={lbl}>Entrega</div>
                <div style={val}>{method}</div>
                {addr ? <div style={{ ...lbl, marginTop: 2 }}>{addr}</div> : null}
                {sh?.notes ? <div style={{ ...lbl, marginTop: 2 }}>{sh.notes}</div> : null}
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {o.items.map((it) => (
                <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--ink2)' }}>
                  <span>{it.qty}× {it.name}</span>
                  <span>{money(it.price * it.qty)}</span>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--line)', marginTop: 10, paddingTop: 10, display: 'flex', justifyContent: 'flex-end', gap: 18, fontSize: 13, color: 'var(--ink2)' }}>
              {o.discount > 0 && <span>Descuento: −{money(o.discount)} {o.coupon_code && `(${o.coupon_code})`}</span>}
              {o.shipping_cost > 0 && <span>Envío: {money(o.shipping_cost)}</span>}
              <span style={{ color: 'var(--ink)', fontWeight: 800, fontSize: 15 }}>Total: {money(o.total)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
