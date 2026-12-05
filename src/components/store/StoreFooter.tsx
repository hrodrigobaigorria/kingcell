import Link from 'next/link';
import s from './store.module.css';

export default function StoreFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.footGrid}>
        <div className={s.footAbout}>
          <Link href="/" className={s.logo}>
            <span>Kingcell</span>
            <svg viewBox="0 0 28 28" fill="none">
              <g transform="rotate(14 14 14)">
                <rect x="9" y="3.5" width="12" height="21" rx="3" stroke="currentColor" strokeWidth="2.1" />
                <line x1="12.5" y1="20.3" x2="17.5" y2="20.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
              </g>
            </svg>
          </Link>
          <p>La tienda de tecnología con los mejores precios en celulares, accesorios y electrónica.</p>
          <span className={s.fiscal}>
            <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
              <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.6" />
              <path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Data Fiscal
          </span>
        </div>
        <div>
          <h5>Ayuda</h5>
          <Link href="/terminos">Términos y condiciones</Link>
          <Link href="/privacidad">Política de privacidad</Link>
          <Link href="/arrepentimiento">Botón de arrepentimiento</Link>
          <Link href="/libro-de-quejas">Libro de quejas online</Link>
        </div>
        <div>
          <h5>Kingcell</h5>
          <Link href="/">Inicio</Link>
          <Link href="/carrito">Carrito</Link>
          <Link href="/cuenta">Mi cuenta</Link>
        </div>
      </div>
      <div className={s.footBottom}>© 2026 Kingcell. Todos los derechos reservados. Precios en pesos argentinos.</div>
    </footer>
  );
}
