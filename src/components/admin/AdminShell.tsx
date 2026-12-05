'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import s from '@/app/admin/admin.module.css';
import Icon from './AdminIcon';

const ICONS: Record<string, ReactNode> = {
  resumen: (
    <svg viewBox="0 0 24 24" fill="none">
      <rect x="3" y="3" width="7" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  ),
  productos: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M3 8l9-5 9 5-9 5-9-5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M3 8v8l9 5 9-5V8M12 13v8" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  categorias: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  pedidos: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M5 7h15l-1.5 9.5a2 2 0 0 1-2 1.7H8.3a2 2 0 0 1-2-1.6L4 4H2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="21" r="1.4" fill="currentColor" />
      <circle cx="17" cy="21" r="1.4" fill="currentColor" />
    </svg>
  ),
  ajustes: (
    <svg viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  ),
  importar: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M12 16V4m0 0L8 8m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  cupones: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M3 9a2 2 0 0 0 2-2V5h14v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2v2H5v-2a2 2 0 0 0-2-2V9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M10 9l4 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  envios: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="7.5" cy="17" r="1.6" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.5" cy="17" r="1.6" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  ),
  oportunidades: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.3 1 2.1V16h6v-.4c0-.8.4-1.5 1-2.1A6 6 0 0 0 12 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

type Item = { key: string; label: string; href: string; soon?: boolean };
const NAV: Item[] = [
  { key: 'resumen', label: 'Resumen', href: '/admin' },
  { key: 'productos', label: 'Productos', href: '/admin/productos' },
  { key: 'importar', label: 'Importar', href: '/admin/importar' },
  { key: 'categorias', label: 'Categorías', href: '/admin/categorias' },
  { key: 'pedidos', label: 'Pedidos', href: '/admin/pedidos' },
  { key: 'cupones', label: 'Cupones', href: '/admin/cupones' },
  { key: 'envios', label: 'Envíos', href: '/admin/envios' },
  { key: 'oportunidades', label: 'Oportunidades', href: '/admin/oportunidades' },
  { key: 'ajustes', label: 'Ajustes', href: '/admin/ajustes' },
];

const TITLES: Record<string, string> = {
  '/admin': 'Resumen',
  '/admin/productos': 'Productos',
  '/admin/importar': 'Importar productos',
  '/admin/categorias': 'Categorías',
  '/admin/pedidos': 'Pedidos',
  '/admin/cupones': 'Cupones',
  '/admin/envios': 'Envíos',
  '/admin/oportunidades': 'Oportunidades de importación',
  '/admin/ajustes': 'Ajustes',
};

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/admin';
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobile, setMobile] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 860px)');
    const update = () => { setMobile(media.matches); if (!media.matches) setOpen(false); };
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => { if (sidebarRef.current) sidebarRef.current.inert = mobile && !open; }, [mobile, open]);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const sidebar = sidebarRef.current;
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'Tab' && sidebar) {
        const nodes = Array.from(sidebar.querySelectorAll<HTMLElement>('a[href],button:not(:disabled)')).filter(el=>el.getClientRects().length>0);
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    sidebar?.querySelector<HTMLElement>('a[aria-current="page"]')?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', close);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', close); previous?.focus(); };
  }, [open]);

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));
  const title = TITLES[pathname] || (Object.entries(TITLES).find(([h]) => h !== '/admin' && pathname.startsWith(h))?.[1] ?? 'Panel');

  async function logout() {
    setLoggingOut(true);
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    router.replace('/admin/login');
    router.refresh();
  }

  const logo = (
    <svg viewBox="0 0 28 28" fill="none">
      <g transform="rotate(14 14 14)">
        <rect x="9" y="3.5" width="12" height="21" rx="3" stroke="currentColor" strokeWidth="2.1" />
        <line x1="12.5" y1="20.3" x2="17.5" y2="20.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </g>
    </svg>
  );

  return (
    <div className={s.shell}>
      {open && <button className={s.scrimMobile} onClick={() => setOpen(false)} aria-label="Cerrar menú" />}
      <aside ref={sidebarRef} id="admin-navigation" className={`${s.sidebar} ${open ? s.sidebarOpen : ''}`}>
        <button className={s.sideClose} aria-label="Cerrar navegación" onClick={()=>setOpen(false)}><Icon name="close" /></button>
        <div className={s.sideBrandWrap}><div className={s.sbrand}>
          <span>Kingcell</span>
          {logo}
        </div><span className={s.workspaceLabel}>Administración</span></div>
        <nav className={s.nav} aria-label="Administración">
          <div className={s.navLabel}>ESPACIO DE TRABAJO</div>
          {NAV.map((it) => (
            <Link
              key={it.key}
              href={it.href}
              className={`${s.navItem} ${isActive(it.href) ? s.navActive : ''}`}
              aria-current={isActive(it.href) ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {ICONS[it.key]}
              <span>{it.label}</span>
              {it.soon && <span className={s.navSoon}>pronto</span>}
            </Link>
          ))}
        </nav>
        <div className={s.sideTip}><Icon name="store" /><div><b>Tu tienda Kingcell</b><span>Todo lo que necesitás, en un lugar.</span></div></div>
        <div className={s.sideFoot}>
          <a className={s.navItem} href="/?preview=kc7q2z" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 12a8 8 0 0 1 16 0 8 8 0 0 1-16 0Z" stroke="currentColor" strokeWidth="1.8" />
              <path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z" stroke="currentColor" strokeWidth="1.8" />
            </svg>
            <span>Ver tienda</span>
          </a>
          <button className={s.navItem} onClick={logout} disabled={loggingOut}>
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M15 12H4m0 0 4-4m-4 4 4 4M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{loggingOut ? 'Cerrando…' : 'Cerrar sesión'}</span>
          </button>
        </div>
      </aside>

      <div className={s.main}>
        <header className={s.topbar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className={s.mobileToggle} onClick={() => setOpen(!open)} aria-label="Menú" aria-expanded={open} aria-controls="admin-navigation">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <div className={s.breadcrumb}><span>Administración</span><Icon name="chevron" /><h1 className={s.topTitle}>{title}</h1></div>
          </div>
          <div className={s.topRight}>
            <a className={s.view} href="/?preview=kc7q2z" target="_blank" rel="noopener">
              <Icon name="store" />Ver tienda
            </a>
            <div className={s.adminProfile}><span>K</span><div><b>Kingcell</b><small>Administrador</small></div></div>
          </div>
        </header>
        <main className={s.content}>{children}</main>
      </div>
    </div>
  );
}
