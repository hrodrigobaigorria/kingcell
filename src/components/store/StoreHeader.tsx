'use client';

import Link from 'next/link';
import { useCart } from '@/lib/cart';
import s from './store.module.css';

const PHONE = (
  <svg viewBox="0 0 28 28" fill="none">
    <g transform="rotate(14 14 14)">
      <rect x="9" y="3.5" width="12" height="21" rx="3" stroke="currentColor" strokeWidth="2.1" />
      <line x1="12.5" y1="20.3" x2="17.5" y2="20.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </g>
  </svg>
);

export default function StoreHeader({ checkout = false }: { checkout?: boolean }) {
  const { count } = useCart();
  return (
    <header className={s.header}>
      <div className={`${s.headRow} ${checkout ? s.checkoutHeadRow : ''}`}>
        <Link href="/" className={s.logo}>
          <span>Kingcell</span>
          {PHONE}
        </Link>
        <div className={s.spacer} />
        {!checkout && <Link href="/cuenta" className={s.hact}>
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
            <path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke="currentColor" strokeWidth="1.8" />
          </svg>
          <span>Mi cuenta</span>
        </Link>}
        <Link href="/carrito" className={s.hact} aria-label={checkout ? 'Volver al carrito' : 'Carrito'}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M3 3h2l3 13h10l3-10H6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="9" cy="21" r="1.4" fill="currentColor" />
            <circle cx="18" cy="21" r="1.4" fill="currentColor" />
          </svg>
          <span>{checkout ? 'Volver al carrito' : 'Carrito'}</span>
          {!checkout && count > 0 && <em className={s.cnt} style={{ fontStyle: 'normal' }}>{count}</em>}
        </Link>
      </div>
    </header>
  );
}
