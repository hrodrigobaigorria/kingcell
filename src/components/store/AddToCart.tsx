'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/cart';
import type { Product } from '@/lib/types';
import s from './store.module.css';

export default function AddToCart({ product }: { product: Product }) {
  const { add } = useCart();
  const router = useRouter();
  const [show, setShow] = useState(false);
  const out = product.stock <= 0;

  function doAdd() {
    add(product);
    setShow(true);
    setTimeout(() => setShow(false), 1800);
  }
  function buyNow() {
    add(product);
    router.push('/carrito');
  }

  return (
    <>
      <div className={s.pdBuy}>
        <button className={s.btnPrimary} onClick={buyNow} disabled={out}>
          {out ? 'Sin stock' : 'Comprar ahora'}
        </button>
        <button className={s.btnGhost} onClick={doAdd} disabled={out}>
          Agregar al carrito
        </button>
      </div>
      <div className={`${s.toast} ${show ? s.show : ''}`}>
        <svg viewBox="0 0 24 24" fill="none">
          <path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Agregado al carrito
      </div>
    </>
  );
}
