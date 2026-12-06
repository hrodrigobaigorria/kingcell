'use client';

import { useState } from 'react';
import s from './store.module.css';

// Galería de la ficha: foto principal grande + miniaturas (principal + secundarias).
export default function ProductGallery({ main, images, alt }: { main: string; images: string[]; alt: string }) {
  const all = [main, ...(images || [])].filter(Boolean);
  const [active, setActive] = useState(0);
  const current = all.length ? all[Math.min(active, all.length - 1)] : '';
  return (
    <div>
      <div className={s.pdImg}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {current ? <img src={current} alt={alt} /> : null}
      </div>
      {all.length > 1 && (
        <div className={s.pdThumbs}>
          {all.map((u, i) => (
            <button
              key={i}
              type="button"
              className={`${s.pdThumb} ${i === active ? s.pdThumbOn : ''}`}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-label={`Ver foto ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
