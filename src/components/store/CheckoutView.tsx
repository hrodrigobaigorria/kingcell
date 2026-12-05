'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { money } from '@/lib/format';
import s from './store.module.css';

const BANK_ALIAS = process.env.NEXT_PUBLIC_BANK_ALIAS || '';
const BANK_CBU = process.env.NEXT_PUBLIC_BANK_CBU || '';
const BANK_NAME = process.env.NEXT_PUBLIC_BANK_NAME || '';
const BANK_ON = !!(BANK_ALIAS || BANK_CBU);

type Done = { id: number; next: string; whatsappUrl: string; payment: string };
type Pay = 'mercadopago' | 'whatsapp' | 'transferencia';

export default function CheckoutView({ email = '', mpEnabled = false }: { email?: string; mpEnabled?: boolean }) {
  const cart = useCart();
  const [name, setName] = useState('');
  const [mail, setMail] = useState(email);
  const [phone, setPhone] = useState('');
  const [ship, setShip] = useState<'retiro' | 'envio'>('retiro');
  const [addr, setAddr] = useState({ street: '', city: '', province: '', zip: '', notes: '' });
  const [pay, setPay] = useState<Pay>(mpEnabled ? 'mercadopago' : 'whatsapp');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<Done | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || cart.lines.length === 0) return;
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          items: cart.lines.map((l) => ({ id: l.product.id, qty: l.qty })),
          couponCode: cart.coupon?.code || '',
          payment: pay,
          shippingMethod: ship,
          customer: { name, email: mail, phone },
          shipping: ship === 'envio' ? addr : {},
        }),
      });
      const j = await r.json();
      if (!r.ok) {
        setErr(j?.error || 'No se pudo crear el pedido');
        return;
      }
      // Mercado Pago: NO vaciar el carrito acá. Si no paga (o quiere agregar algo más y vuelve),
      // tiene que seguir teniendo sus productos. El carrito se vacía solo al confirmarse el pago
      // (en /pago/retorno con status=approved). Mantenerlo intacto habilita el aviso de "carrito abandonado".
      if (j.next === 'redirect' && j.url) {
        window.location.href = j.url;
        return;
      }
      cart.clear();
      setDone({ id: j.id, next: j.next, whatsappUrl: j.whatsappUrl || '', payment: j.payment });
      if (j.next === 'whatsapp' && j.whatsappUrl) {
        setTimeout(() => {
          window.location.href = j.whatsappUrl;
        }, 900);
      }
    } catch {
      setErr('Error de conexión. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className={s.okPanel}>
        <div className={s.okIc}>✓</div>
        <h2>¡Pedido #{done.id} recibido!</h2>
        {done.next === 'whatsapp' ? (
          <>
            <p>Te llevamos a WhatsApp para confirmarlo con la tienda.</p>
            <a href={done.whatsappUrl} className={s.btnPrimary}>Abrir WhatsApp</a>
          </>
        ) : done.payment === 'transferencia' && BANK_ON ? (
          <>
            <p>Transferí el total y envianos el comprobante para coordinar la entrega.</p>
            <div className={s.bankBox}>
              {BANK_NAME && <div><span>Titular</span><b>{BANK_NAME}</b></div>}
              {BANK_ALIAS && <div><span>Alias</span><b>{BANK_ALIAS}</b></div>}
              {BANK_CBU && <div><span>CBU</span><b>{BANK_CBU}</b></div>}
            </div>
          </>
        ) : (
          <p>Te vamos a contactar para coordinar el pago y la entrega. ¡Gracias por tu compra!</p>
        )}
        <Link href="/" className={s.cartKeep}>Volver a la tienda</Link>
      </div>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <div className={s.cartEmpty}>
        <p>No hay productos para comprar.</p>
        <Link href="/" className={s.btnPrimary}>Ver productos</Link>
      </div>
    );
  }

  return (
    <form className={s.cartGrid} onSubmit={submit}>
      <div className={s.coForm}>
        <section className={s.coCard}>
          <h2>Tus datos</h2>
          <div className={s.coFields}>
            <div>
              <label className={s.fLabel}>Nombre y apellido</label>
              <input className={s.fInput} value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className={s.coRow}>
              <div>
                <label className={s.fLabel}>Email</label>
                <input className={s.fInput} type="email" value={mail} onChange={(e) => setMail(e.target.value)} />
              </div>
              <div>
                <label className={s.fLabel}>Teléfono</label>
                <input className={s.fInput} value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
          </div>
        </section>

        <section className={s.coCard}>
          <h2>Entrega</h2>
          <label className={`${s.opt} ${ship === 'retiro' ? s.optOn : ''}`}>
            <input type="radio" name="ship" checked={ship === 'retiro'} onChange={() => setShip('retiro')} />
            <span><b>Retiro en el local</b><small>Sin costo · coordinamos horario</small></span>
          </label>
          <label className={`${s.opt} ${ship === 'envio' ? s.optOn : ''}`}>
            <input type="radio" name="ship" checked={ship === 'envio'} onChange={() => setShip('envio')} />
            <span><b>Envío a domicilio</b><small>Coordinamos el costo según la zona</small></span>
          </label>
          {ship === 'envio' && (
            <div className={s.coFields}>
              <div>
                <label className={s.fLabel}>Dirección</label>
                <input className={s.fInput} value={addr.street} onChange={(e) => setAddr({ ...addr, street: e.target.value })} required />
              </div>
              <div className={s.coRow}>
                <div>
                  <label className={s.fLabel}>Localidad</label>
                  <input className={s.fInput} value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} required />
                </div>
                <div>
                  <label className={s.fLabel}>Provincia</label>
                  <input className={s.fInput} value={addr.province} onChange={(e) => setAddr({ ...addr, province: e.target.value })} />
                </div>
                <div>
                  <label className={s.fLabel}>CP</label>
                  <input className={s.fInput} value={addr.zip} onChange={(e) => setAddr({ ...addr, zip: e.target.value })} />
                </div>
              </div>
              <div>
                <label className={s.fLabel}>Notas (opcional)</label>
                <input className={s.fInput} value={addr.notes} onChange={(e) => setAddr({ ...addr, notes: e.target.value })} />
              </div>
            </div>
          )}
        </section>

        <section className={s.coCard}>
          <h2>Pago</h2>
          {mpEnabled && (
            <label className={`${s.opt} ${pay === 'mercadopago' ? s.optOn : ''}`}>
              <input type="radio" name="pay" checked={pay === 'mercadopago'} onChange={() => setPay('mercadopago')} />
              <span><b>Mercado Pago</b><small>Tarjeta de crédito, débito, efectivo o dinero en cuenta</small></span>
            </label>
          )}
          <label className={`${s.opt} ${pay === 'whatsapp' ? s.optOn : ''}`}>
            <input type="radio" name="pay" checked={pay === 'whatsapp'} onChange={() => setPay('whatsapp')} />
            <span><b>Coordinar por WhatsApp</b><small>Confirmás el pedido y el pago con la tienda</small></span>
          </label>
          {BANK_ON && (
            <label className={`${s.opt} ${pay === 'transferencia' ? s.optOn : ''}`}>
              <input type="radio" name="pay" checked={pay === 'transferencia'} onChange={() => setPay('transferencia')} />
              <span><b>Transferencia bancaria</b><small>Te mostramos los datos al confirmar</small></span>
            </label>
          )}
        </section>
      </div>

      <aside className={s.cartSum}>
        <h2>Tu pedido</h2>
        {cart.lines.map((l) => (
          <div key={l.product.id} className={s.coMini}>
            <span>{l.qty}× {l.product.name}</span>
            <span>{money(l.product.price * l.qty)}</span>
          </div>
        ))}
        <div className={s.sumRow}><span>Subtotal</span><span>{money(cart.subtotal)}</span></div>
        {cart.discount > 0 && (
          <div className={`${s.sumRow} ${s.sumDisc}`}><span>Descuento</span><span>− {money(cart.discount)}</span></div>
        )}
        <div className={`${s.sumRow} ${s.sumTotal}`}><span>Total</span><span>{money(cart.total)}</span></div>
        {err && <p className={s.fErr}>{err}</p>}
        <button type="submit" className={s.btnPrimary} disabled={busy}>
          {busy ? 'Procesando...' : pay === 'mercadopago' ? 'Ir a pagar' : 'Confirmar pedido'}
        </button>
        <Link href="/carrito" className={s.cartKeep}>Volver al carrito</Link>
      </aside>
    </form>
  );
}
