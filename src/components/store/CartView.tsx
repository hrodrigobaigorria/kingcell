'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { money } from '@/lib/format';
import s from './store.module.css';

export default function CartView() {
  const cart = useCart();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function apply(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim();
    if (!c || busy) return;
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/coupon/validate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: c }),
      });
      const j = await r.json();
      if (!r.ok) {
        setErr(j?.error || 'Cupón inválido');
      } else {
        cart.applyCoupon(j.coupon);
        setCode('');
      }
    } catch {
      setErr('No se pudo validar. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  if (cart.lines.length === 0) {
    return (
      <div className={s.cartEmpty}>
        <p>Tu carrito está vacío.</p>
        <Link href="/" className={s.btnPrimary}>Ver productos</Link>
      </div>
    );
  }

  return (
    <div className={s.cartGrid}>
      <div className={s.cartLines}>
        {cart.lines.map((l) => (
          <div key={l.product.id} className={s.cartLine}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.product.image} alt={l.product.name} className={s.cartImg} />
            <div className={s.cartMid}>
              <Link href={`/producto/${l.product.slug}`} className={s.cartName}>{l.product.name}</Link>
              <span className={s.cartUnit}>{money(l.product.price)} c/u</span>
              <div className={s.qty}>
                <button type="button" aria-label="Restar" onClick={() => cart.setQty(l.product.id, -1)}>−</button>
                <span>{l.qty}</span>
                <button type="button" aria-label="Sumar" onClick={() => cart.setQty(l.product.id, 1)}>+</button>
                <button type="button" className={s.cartDel} onClick={() => cart.remove(l.product.id)}>Quitar</button>
              </div>
            </div>
            <div className={s.cartLineTotal}>{money(l.product.price * l.qty)}</div>
          </div>
        ))}
      </div>

      <aside className={s.cartSum}>
        <h2>Resumen</h2>

        {cart.coupon ? (
          <div className={s.couponOn}>
            <span>Cupón <b>{cart.coupon.code}</b></span>
            <button type="button" onClick={cart.removeCoupon}>Quitar</button>
          </div>
        ) : (
          <form className={s.couponForm} onSubmit={apply}>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Código de descuento"
              className={s.fInput}
              maxLength={40}
            />
            <button type="submit" className={s.btnGhost} disabled={busy || !code.trim()}>
              {busy ? '...' : 'Aplicar'}
            </button>
          </form>
        )}
        {err && <p className={s.fErr}>{err}</p>}

        <div className={s.sumRow}><span>Subtotal</span><span>{money(cart.subtotal)}</span></div>
        {cart.discount > 0 && (
          <div className={`${s.sumRow} ${s.sumDisc}`}><span>Descuento</span><span>− {money(cart.discount)}</span></div>
        )}
        <div className={`${s.sumRow} ${s.sumTotal}`}><span>Total</span><span>{money(cart.total)}</span></div>
        <p className={s.sumNote}>El costo de envío se calcula en el checkout.</p>

        <Link href="/checkout" className={s.btnPrimary}>Continuar compra</Link>
        <Link href="/" className={s.cartKeep}>Seguir comprando</Link>
      </aside>
    </div>
  );
}
