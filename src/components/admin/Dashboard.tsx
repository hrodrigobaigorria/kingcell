import Link from 'next/link';
import type { Category, Product } from '@/lib/types';
import { money } from '@/lib/format';
import Icon from './AdminIcon';
import s from '@/app/admin/admin.module.css';

const COLORS = ['#4E6540', '#A8C58A', '#C6EA86', '#f3b554', '#C0774E', '#6B7A6A', '#9FB0A3', '#D4DBD0'];

export default function Dashboard({ products, categories, dbReady }: { products: Product[]; categories: Category[]; dbReady: boolean }) {
  const total = products.length;
  const active = products.filter(p => p.active).length;
  const units = products.reduce((n, p) => n + Math.max(0, p.stock), 0);
  const inventoryValue = products.reduce((n, p) => n + p.price * Math.max(0, p.stock), 0);
  const lowStock = products.filter(p => p.stock <= 3).sort((a, b) => a.stock - b.stock);
  const out = products.filter(p => p.stock <= 0).length;
  const onSale = products.filter(p => p.oldPrice > p.price).length;
  const coverage = total ? Math.round(products.filter(p => p.stock > 3).length / total * 100) : 0;
  const byCat = categories.map(c => ({ ...c, n: products.filter(p => p.category === c.id).length })).filter(c => c.n > 0).sort((a,b) => b.n-a.n);
  const uncategorized = total - byCat.reduce((sum, c) => sum + c.n, 0);
  const slices = [...byCat.map((c, i) => ({ name: c.name, n: c.n, color: COLORS[i % COLORS.length] })), ...(uncategorized ? [{ name: 'Sin categoría', n: uncategorized, color: '#CBD3C7' }] : [])];
  let offset = 0;
  const gradient = slices.map(c => { const start = offset; offset += c.n / Math.max(1,total) * 100; return `${c.color} ${start}% ${offset}%`; }).join(', ');
  const recent = [...products].sort((a,b) => b.id-a.id).slice(0,5);
  const kpis = [
    { label:'Productos en catálogo', value:String(total), sub:`${active} visibles en la tienda`, icon:'box' as const, color:s.cBlue },
    { label:'Unidades disponibles', value:units.toLocaleString('es-AR'), sub:`En ${byCat.length} categorías`, icon:'layers' as const, color:s.cViolet },
    { label:'Necesitan reposición', value:String(lowStock.length), sub:`${out} sin stock · ${lowStock.length-out} con stock bajo`, icon:'alert' as const, color:lowStock.length ? s.cAmber : s.cGreen },
    { label:'Valor del inventario', value:money(inventoryValue), sub:'Valuado al precio de venta', icon:'wallet' as const, color:s.cGreen },
  ];
  return <>
    <div className={s.pageIntro}>
      <div><span className={s.eyebrow}>TU TIENDA, DE UN VISTAZO</span><h2>Todo listo para seguir creciendo.</h2><p>El estado de tu catálogo y lo que necesita tu atención.</p></div>
      <Link className={s.add} href="/admin/productos?nuevo=1"><Icon name="plus" />Agregar producto</Link>
    </div>
    {!dbReady && <div className={s.notice}>Estás viendo un catálogo de ejemplo. Conectá la base de datos desde la configuración para guardar tus cambios.</div>}
    <div className={s.kpis}>
      {kpis.map(k => <div className={s.kpi} key={k.label}><div className={s.kpiTop}><span className={s.kpiLabel}>{k.label}</span><span className={`${s.kpiIcon} ${k.color}`}><Icon name={k.icon} /></span></div><div className={s.kpiVal}>{k.value}</div><div className={s.kpiSub}>{k.sub}</div></div>)}
    </div>
    <div className={s.panels}>
      <section className={s.card} aria-labelledby="category-title">
        <div className={s.cardHead}><div><h3 id="category-title">Tu catálogo</h3><p>Distribución de productos por categoría</p></div><Link className={s.link} href="/admin/categorias">Ver categorías</Link></div>
        {total ? <div className={s.categoryChart}>
          <div className={s.donut} style={{ background:`conic-gradient(${gradient})` }} role="img" aria-label={`${total} productos. ${slices.map(c => `${c.name}: ${c.n}`).join('. ')}`}><div><b>{total}</b><span>productos</span></div></div>
          <div className={s.legend}>{slices.map(c => <div className={s.legendRow} key={c.name}><span className={s.legendColor} style={{ background:c.color }} /><span>{c.name}</span><b>{c.n}</b><small>{Math.round(c.n/total*100)}%</small></div>)}</div>
        </div> : <div className={s.empty}>Todavía no hay productos en tu catálogo.</div>}
        <div className={s.catalogFooter}><Icon name="tag" /><span><b>{onSale}</b> productos con precio rebajado</span><Link href="/admin/productos">Gestionar catálogo</Link></div>
      </section>
      <section className={s.card} aria-labelledby="stock-title">
        <div className={s.cardHead}><div><h3 id="stock-title">Salud del inventario</h3><p>Anticipate a las próximas reposiciones</p></div><span className={`${s.badge} ${lowStock.length ? s.tagdeal : s.on}`}>{lowStock.length ? 'Revisar' : total ? 'Al día' : 'Sin datos'}</span></div>
        {lowStock.length ? <div className={s.stockList}>{lowStock.slice(0,4).map(p => <Link href="/admin/productos?stock=low" className={s.miniRow} key={p.id}><span className={s.miniName}>{p.name}</span><span className={s.lowTag}>{p.stock<=0?'Sin stock':`${p.stock} unidades`}</span></Link>)}</div> : <div className={s.healthyEmpty}><span><Icon name={total ? 'check' : 'box'} /></span><h4>{total ? 'Tu stock está al día' : 'Empezá por tu primer producto'}</h4><p>{total ? 'Todos tus productos tienen más de 3 unidades disponibles.' : 'Cuando agregues productos, vas a ver acá las alertas de reposición.'}</p></div>}
        <div className={s.healthFooter}><div><span>Productos con stock suficiente</span><b>{coverage}%</b></div><div className={s.healthTrack}><span style={{width:`${coverage}%`}} /></div><Link className={s.link} href="/admin/productos?stock=low">Revisar inventario</Link></div>
      </section>
    </div>
    <div className={`${s.panels} ${s.bottomPanels}`}>
      <section className={`${s.card} ${s.recentCard}`} aria-labelledby="recent-title">
        <div className={s.cardHead}><div><h3 id="recent-title">Últimos productos agregados</h3><p>Lo más reciente de tu catálogo</p></div><Link className={s.link} href="/admin/productos">Ver todos</Link></div>
        <div className={s.recentList}>{recent.length ? recent.map(p => <Link href={`/admin/productos?buscar=${encodeURIComponent(p.name)}`} className={s.recentRow} key={p.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.miniThumb} src={p.image || '/img/1.jpg'} alt="" />
          <div className={s.recentName}><b>{p.name}</b><span>{p.brand} · {categories.find(c=>c.id===p.category)?.name || p.category}</span></div><strong>{money(p.price)}</strong><span className={`${s.badge} ${p.active?s.on:s.off}`}>{p.active?'Visible':'Oculto'}</span>
        </Link>) : <div className={s.empty}>Agregá tu primer producto para empezar.</div>}</div>
      </section>
      <section className={s.quickCard} aria-labelledby="quick-title"><div className={s.quickIcon}><Icon name="store" /></div><h3 id="quick-title">Tu próxima acción,<br />a un clic.</h3><p>Mantené tu tienda lista para recibir a tus clientes.</p><Link href="/admin/productos?nuevo=1"><span><Icon name="plus" />Agregar un producto</span><Icon name="chevron" /></Link><Link href="/admin/categorias"><span><Icon name="grid" />Revisar categorías</span><Icon name="chevron" /></Link><Link href="/admin/ajustes"><span><Icon name="settings" />Configuración de la tienda</span><Icon name="chevron" /></Link></section>
    </div>
  </>;
}
