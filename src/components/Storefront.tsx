'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Category, Product } from '@/lib/types';
import { money, discountPct, stars } from '@/lib/format';
import { useCart } from '@/lib/cart';
import ProductCard from '@/components/ProductCard';

type SortKey = 'rel' | 'low' | 'high' | 'disc' | 'rate';
const WA = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '';

export default function Storefront({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const cart = useCart();

  // ----- filtros / estado -----
  const [cat, setCat] = useState('all');
  const [brands, setBrands] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('rel');
  const [pmin, setPmin] = useState('');
  const [pmax, setPmax] = useState('');
  const [fShip, setFShip] = useState(false);
  const [fCuot, setFCuot] = useState(false);
  const [fDeal, setFDeal] = useState(false);

  const [favs, setFavs] = useState<Set<number>>(new Set());
  const [quick, setQuick] = useState<Product | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const shopRef = useRef<HTMLDivElement>(null);

  // tema: leer el real tras montar (lo setea el script inline del layout)
  useEffect(() => {
    const cur =
      document.documentElement.getAttribute('data-theme') ||
      (window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
    setTheme(cur as 'light' | 'dark');
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    setTheme(next);
    try {
      localStorage.setItem('kc_theme', next);
    } catch {
      /* ignore */
    }
  }

  // ----- countdown de ofertas -----
  const [clock, setClock] = useState({ h: '02', m: '00', s: '00' });
  useEffect(() => {
    let total = 2 * 3600;
    const id = setInterval(() => {
      total = total <= 0 ? 2 * 3600 : total - 1;
      const h = Math.floor(total / 3600),
        m = Math.floor((total % 3600) / 60),
        s = total % 60;
      const pad = (n: number) => String(n).padStart(2, '0');
      setClock({ h: pad(h), m: pad(m), s: pad(s) });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // ----- toast -----
  const [toastShow, setToastShow] = useState(false);
  useEffect(() => {
    if (!cart.toast) return;
    setToastShow(true);
    const t = setTimeout(() => setToastShow(false), 1800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.toast?.n]);

  // ----- derivados -----
  const brandList = useMemo(
    () => [...new Set(products.map((p) => p.brand))].sort(),
    [products],
  );
  const usedCats = useMemo(
    () => categories.filter((c) => products.some((p) => p.category === c.id)),
    [categories, products],
  );

  const filtered = useMemo(() => {
    const min = +pmin || 0;
    const max = +pmax || Infinity;
    let list = products.filter((p) => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (brands.size && !brands.has(p.brand)) return false;
      if (q && !(p.name + ' ' + p.brand).toLowerCase().includes(q.toLowerCase())) return false;
      if (p.price < min || p.price > max) return false;
      if (fShip && !p.freeShipping) return false;
      if (fCuot && p.cuotas < 6) return false;
      if (fDeal && discountPct(p.price, p.oldPrice) < 25) return false;
      return true;
    });
    if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
    else if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
    else if (sort === 'disc')
      list = [...list].sort(
        (a, b) => discountPct(b.price, b.oldPrice) - discountPct(a.price, a.oldPrice),
      );
    else if (sort === 'rate') list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [products, cat, brands, q, pmin, pmax, fShip, fCuot, fDeal, sort]);

  const deals = useMemo(
    () =>
      products
        .filter((p) => discountPct(p.price, p.oldPrice) >= 25)
        .sort((a, b) => discountPct(b.price, b.oldPrice) - discountPct(a.price, a.oldPrice))
        .slice(0, 8),
    [products],
  );

  // ----- acciones -----
  const toggleFav = (id: number) =>
    setFavs((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  const toggleBrand = (b: string) =>
    setBrands((prev) => {
      const n = new Set(prev);
      n.has(b) ? n.delete(b) : n.add(b);
      return n;
    });
  const scrollToShop = () =>
    shopRef.current &&
    window.scrollTo({ top: shopRef.current.offsetTop - 100, behavior: 'smooth' });
  const pickCat = (c: string) => {
    setCat(c);
    scrollToShop();
  };
  const scrollToDeals = () => {
    document.getElementById('deals')?.scrollIntoView({ behavior: 'smooth' });
  };

  function checkout() {
    if (!cart.lines.length) return;
    const txt = cart.lines
      .map((l) => `• ${l.qty}x ${l.product.name} — ${money(l.product.price * l.qty)}`)
      .join('\n');
    const msg = `¡Hola Kingcell! Quiero hacer este pedido:\n\n${txt}\n\nTotal: ${money(
      cart.subtotal,
    )}`;
    if (!WA) {
      cart.notify('Configurá el número de WhatsApp');
      return;
    }
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, '_blank');
  }

  // ----- chips activos -----
  const activeChips: { label: string; clear: () => void }[] = [];
  if (cat !== 'all')
    activeChips.push({
      label: categories.find((x) => x.id === cat)?.name || cat,
      clear: () => setCat('all'),
    });
  brands.forEach((b) => activeChips.push({ label: b, clear: () => toggleBrand(b) }));
  if (q) activeChips.push({ label: `"${q}"`, clear: () => setQ('') });

  const quickChip = (t: string) => {
    if (t === 'Apple' || t === 'Samsung') setBrands(new Set([t]));
  };

  const logoMark = (
    <span className="mark">
      <svg viewBox="0 0 28 28" fill="none">
        <g transform="rotate(14 14 14)">
          <rect x="9" y="3.5" width="12" height="21" rx="3" stroke="currentColor" strokeWidth="2.1" />
          <line x1="12.5" y1="20.3" x2="17.5" y2="20.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  );

  return (
    <>
      {/* ===== HEADER ===== */}
      <header className="top">
        <div className="topbar">
          <a className="logo" href="#" onClick={(e) => e.preventDefault()}>
            <b>Kingcell</b>
            {logoMark}
          </a>
          <button className="loc">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8" />
            </svg>
            <span>
              <small>Enviar a</small>Buenos Aires
            </span>
          </button>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              scrollToShop();
            }}
          >
            <select value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="all">Todas las categorías</option>
              {usedCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar iPhone, Samsung, auriculares, cargadores..."
              autoComplete="off"
            />
            <button type="submit" aria-label="Buscar">
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </form>
          <div className="acts">
            <button className="theme-tgl" onClick={toggleTheme} aria-label="Tema">
              {theme === 'dark' ? (
                <svg viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.8" />
                  <path
                    d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
              )}
            </button>
            <a className="iconbtn acctcol" href="/cuenta" onClick={(e) => e.preventDefault()}>
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
                <path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke="currentColor" strokeWidth="1.8" />
              </svg>
              <span>
                <small>Hola,</small>Ingresá
              </span>
            </a>
            <button className="iconbtn">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 20s-7-4.3-7-9.3A4 4 0 0 1 12 7a4 4 0 0 1 7 3.7C19 15.7 12 20 12 20Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
              <span style={{ fontWeight: 700 }}>{favs.size}</span>
            </button>
            <button className="iconbtn" onClick={cart.openCart}>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M5 7h15l-1.5 9.5a2 2 0 0 1-2 1.7H8.3a2 2 0 0 1-2-1.6L4 4H2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="9" cy="21" r="1.4" fill="currentColor" />
                <circle cx="17" cy="21" r="1.4" fill="currentColor" />
              </svg>
              <span>Carrito</span>
              {cart.count > 0 && (
                <em className="cnt" style={{ display: 'grid', fontStyle: 'normal' }}>
                  {cart.count}
                </em>
              )}
            </button>
          </div>
        </div>
        <nav className="cats">
          <div className="catbar">
            <a className="mega" onClick={(e) => e.preventDefault()}>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Categorías
            </a>
            {categories.slice(0, 6).map((c) => (
              <a key={c.id} onClick={() => pickCat(c.id)}>
                {c.name}
              </a>
            ))}
            <a className="hot" onClick={scrollToDeals}>
              🔥 Ofertas
            </a>
            <a onClick={(e) => e.preventDefault()}>Cuotas sin interés</a>
            <a onClick={(e) => e.preventDefault()}>Ayuda</a>
          </div>
        </nav>
      </header>

      <main className="wrap">
        {/* ===== HERO ===== */}
        <section className="hero">
          <div className="banner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="bg" src="/img/banner.jpg" alt="" />
            <div className="ov" />
            <div className="bc">
              <span className="eyebrow">Hot Sale tecnología</span>
              <h1>Los celulares top, hasta 35% OFF</h1>
              <p>iPhone, Samsung y Xiaomi con 12 cuotas sin interés y envío gratis en el día.</p>
              <a className="cta" onClick={scrollToDeals}>
                Ver ofertas
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>
          </div>
          <div className="promos">
            <div className="promo p1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="bg" src="/img/deliv.jpg" alt="" />
              <div className="pc">
                <div>
                  <b>Envío gratis</b>
                  <br />
                  <span>En compras desde $ 50.000</span>
                </div>
                <a onClick={scrollToShop}>Comprar</a>
              </div>
            </div>
            <div className="promo p2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="bg" src="/img/acc.jpg" alt="" />
              <div className="pc">
                <div>
                  <b>Liquidación accesorios</b>
                  <br />
                  <span>Fundas, cargadores y más</span>
                </div>
                <a onClick={() => pickCat('accesorios')}>Ver todo</a>
              </div>
            </div>
          </div>
        </section>

        {/* ===== SHORTCUTS ===== */}
        <section className="shortcuts">
          {categories.map((c) => (
            <button key={c.id} className="scut" onClick={() => pickCat(c.id)}>
              <div className="tile">
                <svg viewBox="0 0 64 64">
                  <use href={`#${c.icon}`} />
                </svg>
              </div>
              <span>{c.name}</span>
            </button>
          ))}
        </section>

        {/* ===== FLASH DEALS ===== */}
        <section className="flash" id="deals">
          <div className="fh">
            <h2>
              <span className="bolt">⚡</span> Ofertas relámpago
            </h2>
            <div className="timer">
              Termina en <span className="box">{clock.h}</span>:<span className="box">{clock.m}</span>:
              <span className="box">{clock.s}</span>
            </div>
          </div>
          <div className="deal-row">
            {deals.map((p) => (
              <ProductCard key={p.id} product={p} isFav={favs.has(p.id)} onFav={toggleFav} onQuick={setQuick} />
            ))}
          </div>
        </section>

        {/* ===== SHOP ===== */}
        <div className="sec-head">
          <h2>Todos los productos</h2>
        </div>
        <div className="shop" ref={shopRef}>
          <aside className="filters">
            <div className="fcard">
              <h4>Categoría</h4>
              <div>
                {[{ id: 'all', name: 'Todas' }, ...usedCats].map((c) => {
                  const n =
                    c.id === 'all'
                      ? products.length
                      : products.filter((p) => p.category === c.id).length;
                  return (
                    <label key={c.id} className={`fchip ${cat === c.id ? 'active' : ''}`} onClick={() => setCat(c.id)}>
                      <input type="radio" name="cat" checked={cat === c.id} readOnly /> {c.name}
                      <span className="n">{n}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="fcard">
              <h4>Precio</h4>
              <div className="price-in">
                <input value={pmin} onChange={(e) => setPmin(e.target.value)} placeholder="Mínimo" inputMode="numeric" />
                <input value={pmax} onChange={(e) => setPmax(e.target.value)} placeholder="Máximo" inputMode="numeric" />
              </div>
            </div>
            <div className="fcard">
              <h4>Marca</h4>
              <div>
                {brandList.map((b) => (
                  <label key={b} className={`fchip ${brands.has(b) ? 'active' : ''}`}>
                    <input type="checkbox" checked={brands.has(b)} onChange={() => toggleBrand(b)} /> {b}
                    <span className="n">{products.filter((p) => p.brand === b).length}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="fcard">
              <h4>Beneficios</h4>
              <label className="fchip">
                <input type="checkbox" checked={fShip} onChange={(e) => setFShip(e.target.checked)} /> Envío gratis
              </label>
              <label className="fchip">
                <input type="checkbox" checked={fCuot} onChange={(e) => setFCuot(e.target.checked)} /> Cuotas sin interés
              </label>
              <label className="fchip">
                <input type="checkbox" checked={fDeal} onChange={(e) => setFDeal(e.target.checked)} /> En oferta
              </label>
            </div>
          </aside>

          <div>
            <div className="chips">
              {activeChips.map((c, i) => (
                <button key={`a${i}`} className="chip active" onClick={c.clear}>
                  {c.label} ✕
                </button>
              ))}
              {['Más vendidos', 'Nuevos', 'Reacondicionados', 'Apple', 'Samsung'].map((t) => (
                <button key={t} className="chip" onClick={() => quickChip(t)}>
                  {t}
                </button>
              ))}
            </div>
            <div className="gridtop">
              <div className="count">
                Mostrando <b>{filtered.length}</b> resultados
              </div>
              <div className="sort">
                Ordenar por
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                  <option value="rel">Más relevantes</option>
                  <option value="low">Menor precio</option>
                  <option value="high">Mayor precio</option>
                  <option value="disc">Mayor descuento</option>
                  <option value="rate">Mejor calificados</option>
                </select>
              </div>
            </div>
            <div className="grid">
              {filtered.length ? (
                filtered.map((p) => (
                  <ProductCard key={p.id} product={p} isFav={favs.has(p.id)} onFav={toggleFav} onQuick={setQuick} />
                ))
              ) : (
                <div style={{ padding: 50, color: 'var(--ink-3)', gridColumn: '1/-1', textAlign: 'center' }}>
                  No encontramos productos con esos filtros.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ===== TRUST ===== */}
        <section className="trust">
          <div className="tcard">
            <div className="ic">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z" stroke="currentColor" strokeWidth="1.7" />
                <circle cx="7" cy="17" r="2" stroke="currentColor" strokeWidth="1.7" />
                <circle cx="18" cy="17" r="2" stroke="currentColor" strokeWidth="1.7" />
              </svg>
            </div>
            <div>
              <b>Envío gratis</b>
              <span>En el día en CABA y GBA</span>
            </div>
          </div>
          <div className="tcard">
            <div className="ic">
              <svg viewBox="0 0 24 24" fill="none">
                <rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.7" />
                <path d="M3 10h18" stroke="currentColor" strokeWidth="1.7" />
              </svg>
            </div>
            <div>
              <b>12 cuotas sin interés</b>
              <span>Con todas las tarjetas</span>
            </div>
          </div>
          <div className="tcard">
            <div className="ic">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 3 4 6v6c0 5 3.5 7.5 8 9 4.5-1.5 8-4 8-9V6z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                <path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <b>Garantía oficial</b>
              <span>Productos 100% originales</span>
            </div>
          </div>
          <div className="tcard">
            <div className="ic">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M3 12a9 9 0 1 0 3-6.7" stroke="currentColor" strokeWidth="1.7" />
                <path d="M3 4v4h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <b>Devolución gratis</b>
              <span>Tenés 30 días</span>
            </div>
          </div>
        </section>
      </main>

      {/* ===== FOOTER ===== */}
      <footer>
        <div className="foot">
          <div className="about">
            <a className="logo" href="#" onClick={(e) => e.preventDefault()}>
              <b>Kingcell</b>
              {logoMark}
            </a>
            <p>La tienda de tecnología con los mejores precios en celulares, accesorios y electrónica.</p>
            <div className="pays">
              {['VISA', 'MC', 'AMEX', 'MP', 'CABAL'].map((p) => (
                <span key={p} className="pay">
                  {p}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h5>Comprar</h5>
            <a onClick={() => pickCat('celulares')}>Celulares</a>
            <a onClick={() => pickCat('accesorios')}>Accesorios</a>
            <a onClick={() => pickCat('audio')}>Audio</a>
            <a onClick={() => pickCat('smartwatch')}>Smartwatch</a>
            <a onClick={scrollToDeals}>Ofertas</a>
          </div>
          <div>
            <h5>Ayuda</h5>
            <a onClick={(e) => e.preventDefault()}>Cómo comprar</a>
            <a onClick={(e) => e.preventDefault()}>Medios de pago</a>
            <a onClick={(e) => e.preventDefault()}>Envíos</a>
            <a onClick={(e) => e.preventDefault()}>Devoluciones</a>
            <a onClick={(e) => e.preventDefault()}>Contacto</a>
          </div>
          <div>
            <h5>Kingcell</h5>
            <a onClick={(e) => e.preventDefault()}>Sobre nosotros</a>
            <a onClick={(e) => e.preventDefault()}>Términos y condiciones</a>
            <a onClick={(e) => e.preventDefault()}>Privacidad</a>
          </div>
        </div>
        <div className="foot-bottom">
          © 2026 Kingcell. Todos los derechos reservados. Precios en pesos argentinos.
        </div>
      </footer>

      {/* ===== CART DRAWER ===== */}
      <div className={`scrim ${cart.open ? 'show' : ''}`} onClick={cart.closeCart} />
      <aside className={`drawer ${cart.open ? 'show' : ''}`} aria-label="Carrito">
        <div className="dh">
          <b>Tu carrito</b>
          <button className="close" onClick={cart.closeCart}>
            <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
              <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="items">
          {cart.lines.length === 0 ? (
            <div className="emptycart">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M5 7h15l-1.5 9.5a2 2 0 0 1-2 1.7H8.3a2 2 0 0 1-2-1.6L4 4H2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="9" cy="21" r="1.4" fill="currentColor" />
                <circle cx="17" cy="21" r="1.4" fill="currentColor" />
              </svg>
              <p>Tu carrito está vacío</p>
            </div>
          ) : (
            cart.lines.map(({ product: p, qty }) => (
              <div className="citem" key={p.id}>
                <div className="thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt="" />
                </div>
                <div className="ci-b">
                  <div className="t">{p.name}</div>
                  <div className="p num">{money(p.price * qty)}</div>
                  <div className="qty">
                    <button onClick={() => cart.setQty(p.id, -1)}>−</button>
                    <span>{qty}</span>
                    <button onClick={() => cart.setQty(p.id, 1)}>+</button>
                  </div>
                </div>
                <button className="rm" onClick={() => cart.remove(p.id)}>
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>
        {cart.lines.length > 0 && (
          <div className="dfoot">
            <div className="srow">
              <span>Subtotal</span>
              <span className="num">{money(cart.subtotal)}</span>
            </div>
            <div className="srow">
              <span>Envío</span>
              <span style={{ color: 'var(--green)', fontWeight: 700 }}>Gratis</span>
            </div>
            <div className="total">
              <b>Total</b>
              <span className="amt num">{money(cart.subtotal)}</span>
            </div>
            <button className="checkout wa" onClick={checkout}>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Zm5.6 14.2c-.2.6-1.2 1.2-1.7 1.2-.4 0-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1-1.4-1-2.6 0-1.3.6-1.9.9-2.1.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6c-.2.2-.3.4-.1.7.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.2.1.4.1.6-.1l.7-.9c.2-.2.4-.2.6-.1l1.9.9c.2.1.4.2.4.3.1.1.1.6-.1 1.2Z" />
              </svg>
              Finalizar compra por WhatsApp
            </button>
            <div className="ship-note">✓ Llega gratis mañana comprando ahora</div>
          </div>
        )}
      </aside>

      {/* ===== QUICKVIEW ===== */}
      {quick && (
        <div className="modal show" onClick={(e) => e.target === e.currentTarget && setQuick(null)}>
          <div className="mcard">
            <button className="mclose" onClick={() => setQuick(null)}>
              <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <div className="mimg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={quick.image} alt={quick.name} />
            </div>
            <div className="mbody">
              <div className="brandlbl">{quick.brand}</div>
              <h3>{quick.name}</h3>
              <div className="rating">
                <span className="st" style={{ color: 'var(--star)' }}>
                  {stars(quick.rating)}
                </span>
                <span className="rv">
                  {quick.rating.toFixed(1)} · {quick.reviews.toLocaleString('es-AR')} opiniones
                </span>
              </div>
              <div className="old num">{money(quick.oldPrice)}</div>
              <div className="now num">
                {money(quick.price)}
                <span className="off">{discountPct(quick.price, quick.oldPrice)}% OFF</span>
              </div>
              <div className="cuotas">
                <b style={{ color: 'var(--green)' }}>{quick.cuotas} cuotas sin interés</b> de{' '}
                <span className="num">{money(quick.price / quick.cuotas)}</span>
              </div>
              <ul className="specs">
                {quick.freeShipping && (
                  <li>
                    <svg viewBox="0 0 24 24" fill="none">
                      <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z" stroke="currentColor" strokeWidth="1.7" />
                      <circle cx="7" cy="17" r="2" stroke="currentColor" strokeWidth="1.7" />
                    </svg>
                    Envío gratis, llega mañana
                  </li>
                )}
                <li>
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M12 3 4 6v6c0 5 3.5 7.5 8 9 4.5-1.5 8-4 8-9V6z" stroke="currentColor" strokeWidth="1.7" />
                  </svg>
                  Garantía oficial 12 meses
                </li>
                <li>
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Devolución gratis dentro de 30 días
                </li>
                <li>
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" />
                  </svg>
                  Producto nuevo, sellado y original
                </li>
              </ul>
              <div className="mbuy">
                <button className="add" onClick={() => cart.add(quick)}>
                  Agregar al carrito
                </button>
                <button
                  className="buy"
                  onClick={() => {
                    cart.add(quick);
                    setQuick(null);
                    cart.openCart();
                  }}
                >
                  Comprar ahora
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== TOAST ===== */}
      <div className={`toast ${toastShow ? 'show' : ''}`}>
        <svg viewBox="0 0 24 24" fill="none">
          <path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{cart.toast?.msg}</span>
      </div>
    </>
  );
}
