'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/lib/cart';
import s from './store.module.css';

export default function ReturnView() {
  const sp = useSearchParams();
  const cart = useCart();
  const status = sp.get('status') || sp.get('collection_status') || '';
  const orderId = sp.get('external_reference') || '';
  const ok = status === 'approved';
  const pending = status === 'pending' || status === 'in_process';

  useEffect(() => {
    if (ok) cart.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok]);

  return (
    <div className={s.okPanel}>
      <div className={s.okIc} style={ok ? undefined : pending ? { background: 'var(--amber, #e6a700)' } : { background: 'var(--deal)' }}>
        {ok ? '✓' : pending ? '⏳' : '✕'}
      </div>
      {ok ? (
        <>
          <h2>¡Pago aprobado!</h2>
          <p>Recibimos tu pago{orderId ? ` del pedido #${orderId}` : ''}. Te vamos a contactar para coordinar la entrega.</p>
        </>
      ) : pending ? (
        <>
          <h2>Pago pendiente</h2>
          <p>Tu pago se está acreditando{orderId ? ` (pedido #${orderId})` : ''}. Apenas se confirme, preparamos tu pedido.</p>
        </>
      ) : (
        <>
          <h2>El pago no se completó</h2>
          <p>No se concretó el pago. Podés volver a intentarlo cuando quieras.</p>
          <Link href="/carrito" className={s.btnPrimary}>Volver al carrito</Link>
        </>
      )}
      <Link href="/" className={s.cartKeep}>Volver a la tienda</Link>
    </div>
  );
}
