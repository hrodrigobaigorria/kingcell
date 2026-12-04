'use client';

import { useCart } from '@/lib/cart';
import { money, discountPct, stars } from '@/lib/format';
import type { Product } from '@/lib/types';

export default function ProductCard({
  product: p,
  isFav,
  onFav,
  onQuick,
}: {
  product: Product;
  isFav: boolean;
  onFav: (id: number) => void;
  onQuick: (p: Product) => void;
}) {
  const { add } = useCart();
  const off = discountPct(p.price, p.oldPrice);

  return (
    <article className="card">
      {p.tag === 'deal' && <span className="badge deal">-{off}%</span>}
      {p.tag === 'top' && <span className="badge top">★ Más vendido</span>}
      <button
        className={`fav ${isFav ? 'on' : ''}`}
        onClick={() => onFav(p.id)}
        aria-label="Favorito"
      >
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M12 20s-7-4.3-7-9.3A4 4 0 0 1 12 7a4 4 0 0 1 7 3.7C19 15.7 12 20 12 20Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="imgbox" onClick={() => onQuick(p)}>
        <img src={p.image} alt={p.name} loading="lazy" />
      </div>

      <div className="body">
        <div className="brandlbl">{p.brand}</div>
        <div className="title" onClick={() => onQuick(p)}>
          {p.name}
        </div>
        <div className="rating">
          <span className="st">{stars(p.rating)}</span>
          <span className="rv">
            {p.rating.toFixed(1)} ({p.reviews.toLocaleString('es-AR')})
          </span>
        </div>
        <div className="pricing">
          <div className="old num">{money(p.oldPrice)}</div>
          <div className="row">
            <span className="now num">{money(p.price)}</span>
            <span className="off">{off}% OFF</span>
          </div>
          <div className="cuotas">
            {p.cuotas} cuotas sin interés de <b className="num">{money(p.price / p.cuotas)}</b>
          </div>
        </div>
        {p.freeShipping ? (
          <span className="ship">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="7" cy="17" r="1.6" fill="currentColor" />
              <circle cx="18" cy="17" r="1.6" fill="currentColor" />
            </svg>
            Envío gratis
          </span>
        ) : (
          <span style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 6 }}>Envío a convenir</span>
        )}
        <button className="addbtn" onClick={() => add(p)}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          Agregar
        </button>
      </div>
    </article>
  );
}
