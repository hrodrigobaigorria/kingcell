import type { Metadata } from 'next';
import Countdown from './Countdown';
import s from './proximamente.module.css';

export const metadata: Metadata = {
  title: 'Próximamente',
  description: 'La nueva tienda de tecnología de Kingcell. Abrimos el 20 de diciembre.',
  robots: { index: false, follow: false },
};

export default function Proximamente() {
  return (
    <div className={s.soon}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.bg} src="/img/banner.jpg" alt="" />
      <div className={s.ov} />
      <div className={s.wrap}>
        <div className={s.logo}>
          <b>Kingcell</b>
          <svg viewBox="0 0 28 28" fill="none">
            <g transform="rotate(14 14 14)">
              <rect x="9" y="3.5" width="12" height="21" rx="3" stroke="currentColor" strokeWidth="2.1" />
              <line x1="12.5" y1="20.3" x2="17.5" y2="20.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            </g>
          </svg>
        </div>
        <div className={s.eyebrow}>Próximamente</div>
        <h1 className={s.h1}>La nueva tienda de tecnología de Kingcell</h1>
        <p className={s.lead}>
          Celulares, accesorios y electrónica, con envíos y cuotas sin interés. Al mejor precio. Estamos
          terminando los últimos detalles.
        </p>
        <Countdown />
        <div className={s.chip}>
          <svg viewBox="0 0 24 24" fill="none">
            <rect x="3" y="5" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M3 9h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Lanzamiento · 20 de diciembre
        </div>
        <div className={s.foot}>Kingcell · Tecnología</div>
      </div>
    </div>
  );
}
