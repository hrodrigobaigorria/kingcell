'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Category, Product } from '@/lib/types';
import { money, discountPct } from '@/lib/format';
import s from '@/app/admin/admin.module.css';
import Icon from './AdminIcon';
import ImageSearchPicker from './ImageSearchPicker';

type Form = {
  id: number | null;
  name: string;
  brand: string;
  category: string;
  price: string;
  oldPrice: string;
  cuotas: string;
  stock: string;
  tag: '' | 'top' | 'deal';
  freeShipping: boolean;
  active: boolean;
  image: string;
  images: string[];
};

export default function AdminPanel({
  initial,
  categories,
  dbReady,
  initialStock = 'all',
  initialQuery = '',
  createOnLoad = false,
}: {
  initial: Product[];
  categories: Category[];
  dbReady: boolean;
  initialStock?: string;
  initialQuery?: string;
  createOnLoad?: boolean;
}) {
  const [products, setProducts] = useState<Product[]>(initial);
  const [q, setQ] = useState(initialQuery);
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [stock, setStock] = useState(initialStock === 'low' ? 'low' : 'all');
  const [order, setOrder] = useState('recent');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [imgSearch, setImgSearch] = useState(false);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setQ(initialQuery); setStock(initialStock === 'low' ? 'low' : 'all'); setPage(1); }, [initialQuery, initialStock]);
  useEffect(() => { if (createOnLoad) openAdd(); }, [createOnLoad]);
  useEffect(() => {
    if (!open && confirmId === null) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = modalRef.current;
    dialog?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !uploading && !deleting) { setOpen(false); setForm(null); setConfirmId(null); }
      if (e.key === 'Tab' && dialog) {
        const nodes = Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled):not([type="file"]),select,a[href]'));
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || document.activeElement === dialog)) { e.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [open, confirmId, saving, uploading, deleting]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = products.filter(p => {
      if (t && !(p.name + ' ' + p.brand).toLowerCase().includes(t)) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (stock === 'low' && p.stock > 3) return false;
      if (stock === 'out' && p.stock > 0) return false;
      if (status === 'active' && !p.active) return false;
      if (status === 'hidden' && p.active) return false;
      if (status === 'noimg' && p.image.trim()) return false;
      if (status === 'fotos' && (p.image.trim() ? 1 : 0) + (p.images?.length || 0) >= 3) return false;
      return true;
    });
    return list.sort((a,b) => order === 'name' ? a.name.localeCompare(b.name, 'es') : order === 'price' ? a.price-b.price : order === 'stock' ? a.stock-b.stock : b.id-a.id);
  }, [products, q, category, stock, status, order]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const hasFilters = Boolean(q || category !== 'all' || stock !== 'all' || status !== 'all');
  function resetFilters() { setQ(''); setCategory('all'); setStock('all'); setStatus('all'); setPage(1); }


  const catName = (id: string) => categories.find((c) => c.id === id)?.name || id;

  function openAdd() {
    setForm({
      id: null,
      name: '',
      brand: '',
      category: categories[0]?.id || 'celulares',
      price: '',
      oldPrice: '',
      cuotas: '12',
      stock: '10',
      tag: '',
      freeShipping: true,
      active: true,
      image: '',
      images: [],
    });
    setFormErr('');
    setOpen(true);
  }

  function openEdit(p: Product) {
    setForm({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      price: String(p.price),
      oldPrice: String(p.oldPrice),
      cuotas: String(p.cuotas),
      stock: String(p.stock),
      tag: p.tag || '',
      freeShipping: p.freeShipping,
      active: p.active,
      image: p.image,
      images: p.images || [],
    });
    setFormErr('');
    setOpen(true);
  }

  function closeModal() {
    setOpen(false);
    setForm(null);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    setUploading(true);
    setFormErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.url) setForm((f) => (f ? { ...f, image: j.url } : f));
      else setFormErr(j.error || 'No se pudo subir la imagen');
    } catch {
      setFormErr('Error subiendo la imagen');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function save() {
    if (!form) return;
    if (!form.name.trim()) {
      setFormErr('Poné un nombre');
      return;
    }
    setSaving(true);
    setFormErr('');
    const price = Number(form.price) || 0;
    const body = {
      name: form.name,
      brand: form.brand,
      category: form.category,
      price,
      oldPrice: Number(form.oldPrice) || price,
      cuotas: Number(form.cuotas) || 12,
      stock: Number(form.stock) || 0,
      tag: form.tag || null,
      freeShipping: form.freeShipping,
      active: form.active,
      image: form.image,
      images: form.images,
    };
    const editing = form.id != null;
    try {
      const r = await fetch(editing ? `/api/admin/products/${form.id}` : '/api/admin/products', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.product) {
        setFormErr(j.error || 'No se pudo guardar');
        return;
      }
      setProducts((prev) =>
        editing ? prev.map((p) => (p.id === j.product.id ? j.product : p)) : [j.product, ...prev],
      );
      closeModal();
    } catch {
      setFormErr('Error de conexión');
    } finally {
      setSaving(false);
    }
  }

  async function doDelete(id: number) {
    setDeleting(true);
    setActionError('');
    try {
      const r = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      if (!r.ok) throw new Error('No se pudo eliminar el producto. Intentá nuevamente.');
      setProducts(prev => prev.filter(p => p.id !== id));
      setConfirmId(null);
    } catch (error) { setActionError(error instanceof Error ? error.message : 'Error de conexión'); }
    finally { setDeleting(false); }
  }

  const field = (label: string, el: React.ReactNode) => (
    <label className={s.field}>
      <span>{label}</span>
      {el}
    </label>
  );

  return (
    <>
      <div className={s.pageIntro}>
        <div><span className={s.eyebrow}>CATÁLOGO</span><h2>Productos que hacen tu tienda.</h2><p>Organizá tus productos, actualizá precios y mantené el stock al día.</p></div>
        <button className={s.add} onClick={openAdd}><Icon name="plus" />Agregar producto</button>
      </div>
      <div className={s.productSummary}><span><b>{products.length}</b>productos</span><span><b>{products.filter(p=>p.active).length}</b>visibles</span><span><b>{products.reduce((n,p)=>n+Math.max(0,p.stock),0).toLocaleString('es-AR')}</b>unidades disponibles</span></div>
      {!dbReady && <div className={s.notice}>Catálogo de ejemplo. Conectá la base de datos desde la configuración para guardar tus productos.</div>}
      <div className={s.productTabs} aria-label="Visibilidad de productos">
        {[{key:'all',label:'Todos',n:products.length},{key:'active',label:'Visibles',n:products.filter(p=>p.active).length},{key:'hidden',label:'Ocultos',n:products.filter(p=>!p.active).length},{key:'noimg',label:'Sin imagen',n:products.filter(p=>!p.image.trim()).length},{key:'fotos',label:'Fotos < 3',n:products.filter(p=>(p.image.trim()?1:0)+(p.images?.length||0)<3).length}].map(t=><button key={t.key} className={status===t.key?s.tabActive:undefined} aria-pressed={status===t.key} onClick={()=>{setStatus(t.key);setPage(1);}}>{t.label}<span className={s.tabCount}>{t.n}</span></button>)}
      </div>

      <div className={s.tableWrap}>
        <div className={s.productToolbar}>
          <label className={s.searchField}><Icon name="search" /><input className={s.search} placeholder="Buscar por nombre o marca" aria-label="Buscar productos" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} /></label>
          <div className={s.toolbarFilters}>
            <select className={s.toolbarSelect} aria-label="Filtrar por categoría" value={category} onChange={e=>{setCategory(e.target.value);setPage(1);}}><option value="all">Todas las categorías</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <select className={s.toolbarSelect} aria-label="Filtrar por stock" value={stock} onChange={e=>{setStock(e.target.value);setPage(1);}}><option value="all">Todo el stock</option><option value="low">Stock bajo (hasta 3)</option><option value="out">Sin stock</option></select>
            <select className={s.toolbarSelect} aria-label="Ordenar productos" value={order} onChange={e=>{setOrder(e.target.value);setPage(1);}}><option value="recent">Más recientes</option><option value="name">Nombre: A a Z</option><option value="price">Menor precio</option><option value="stock">Menor stock</option></select>
            {hasFilters && <button className={s.clearFilters} onClick={resetFilters}>Limpiar</button>}
          </div>
        </div>
        <div className={s.tableScroll}>
        <table className={s.table} aria-label="Catálogo de productos">
          <thead>
            <tr>
              <th style={{ width: 56 }}></th>
              <th>Producto</th>
              <th className={s.hidesm}>Categoría</th>
              <th>Precio</th>
              <th className={s.hidesm}>Stock</th>
              <th>Estado</th>
              <th style={{ textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--ink2)' }}>
                  {products.length === 0 ? 'Todavía no hay productos. Agregá el primero.' : 'Sin resultados.'}
                </td>
              </tr>
            ) : (
              visible.map((p) => (
                <tr key={p.id}>
                  <td>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className={s.thumb} src={p.image || '/img/1.jpg'} alt="" />
                  </td>
                  <td>
                    <div className={s.pname}>{p.name}</div>
                    <div className={s.pbrand}>{p.brand}</div>
                  </td>
                  <td className={s.hidesm}>{catName(p.category)}</td>
                  <td>
                    <div className={s.priceValue}>{money(p.price)}</div>
                    {p.oldPrice > p.price && (
                      <div className={s.discountValue}>{discountPct(p.price, p.oldPrice)}% OFF</div>
                    )}
                  </td>
                  <td className={s.hidesm}><span className={`${s.stockValue} ${p.stock<=3?s.stockLow:''}`}>{p.stock} u.</span></td>
                  <td>
                    <span className={`${s.badge} ${p.active ? s.on : s.off}`}>{p.active ? 'Visible' : 'Oculto'}</span>
                    {p.tag === 'top' && <span className={`${s.badge} ${s.tagtop}`} style={{ marginLeft: 6 }}>Top</span>}
                    {p.tag === 'deal' && <span className={`${s.badge} ${s.tagdeal}`} style={{ marginLeft: 6 }}>Oferta</span>}
                  </td>
                  <td>
                    <div className={s.rowacts}>
                      <button onClick={() => openEdit(p)} aria-label={`Editar ${p.name}`} title="Editar producto"><Icon name="edit" /></button>
                      <button className={s.deleteAction} onClick={() => {setConfirmId(p.id);setActionError('');}} aria-label={`Eliminar ${p.name}`} title="Eliminar producto" disabled={!dbReady}><Icon name="trash" /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
        <div className={s.tableFooter}>
          <span aria-live="polite">{filtered.length ? `${(currentPage-1)*pageSize+1}–${Math.min(currentPage*pageSize,filtered.length)} de ${filtered.length} productos` : '0 productos'}</span>
          <div className={s.pagination}><button aria-label="Página anterior" disabled={currentPage<=1} onClick={()=>setPage(currentPage-1)}><Icon name="chevron" /></button><span className={s.pageNumber}>Página {currentPage} de {pages}</span><button aria-label="Página siguiente" disabled={currentPage>=pages} onClick={()=>setPage(currentPage+1)}><Icon name="chevron" /></button></div>
        </div>
      </div>

      {open && form && (
        <div className={s.scrim} onClick={(e) => e.target === e.currentTarget && !saving && !uploading && closeModal()}>
          <div className={s.modal} role="dialog" aria-modal="true" aria-labelledby="product-dialog-title" tabIndex={-1} ref={modalRef}>
            <div className={s.mhead}>
              <div><b id="product-dialog-title">{form.id ? 'Editar producto' : 'Nuevo producto'}</b><p>Los detalles que tus clientes van a ver en la tienda.</p></div>
              <button className={s.closeButton} onClick={closeModal} aria-label="Cerrar formulario" disabled={saving || uploading}><Icon name="close" /></button>
            </div>
            <div className={s.mbody}>
              {formErr && <p className={s.err} role="alert">{formErr}</p>}

              <div className={s.imgrow}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {form.image ? <img className={s.imgprev} src={form.image} alt="Vista previa del producto" /> : <span className={s.imagePlaceholder}><Icon name="box" /></span>}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 16, marginBottom: 6, alignItems: 'center' }}>
                    <label className={s.lnk} style={{ display: 'inline-block' }}>
                      {uploading ? 'Subiendo…' : 'Subir foto'}
                      <input className={s.fileInput} type="file" accept="image/*" onChange={onFile} aria-label="Subir foto del producto" disabled={uploading || saving || !dbReady} />
                    </label>
                    <button type="button" className={s.lnk} onClick={() => setImgSearch(true)}>Buscar imagen</button>
                  </div>
                  <input
                    className={s.input}
                    placeholder="o pegá una URL de imagen"
                    aria-label="URL de la imagen"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ marginTop: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 650 }}>Fotos secundarias <span style={{ color: 'var(--ink3)', fontWeight: 500 }}>({form.images.length}) · se recomiendan al menos 2</span></span>
                  {form.images.length > 0 && (
                    <button type="button" className={s.lnkdel} onClick={() => setForm((f) => (f ? { ...f, images: [] } : f))}>Quitar todas</button>
                  )}
                </div>
                {form.images.length === 0 ? (
                  <p style={{ fontSize: 12.5, color: 'var(--deal)', margin: 0 }}>Usá «Buscar imagen» para elegir la principal y las secundarias juntas (3 o más).</p>
                ) : (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {form.images.map((u, i) => (
                      <div key={i} style={{ position: 'relative', width: 66, height: 66, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--line)' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u} alt={`Secundaria ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        <button
                          type="button"
                          onClick={() => setForm((f) => (f ? { ...f, images: f.images.filter((_, k) => k !== i) } : f))}
                          aria-label="Quitar foto"
                          style={{ position: 'absolute', top: 2, right: 2, width: 18, height: 18, borderRadius: 999, border: 'none', background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: 11, cursor: 'pointer', lineHeight: 1 }}
                        >✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {imgSearch && (
                <ImageSearchPicker
                  initialQuery={form.name || form.brand}
                  onPick={(sel) => setForm((f) => (f ? { ...f, image: sel.image, images: sel.images } : f))}
                  onClose={() => setImgSearch(false)}
                />
              )}

              <h3 className={s.formSection}>Información del producto</h3>
              {field(
                'Nombre',
                <input className={s.input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />,
              )}
              <div className={s.grid2}>
                {field('Marca', <input className={s.input} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />)}
                {field(
                  'Categoría',
                  <select className={s.select} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>,
                )}
                {field('Precio', <input className={s.input} inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />)}
                {field('Precio anterior (tachado)', <input className={s.input} inputMode="numeric" value={form.oldPrice} onChange={(e) => setForm({ ...form, oldPrice: e.target.value })} />)}
                {field('Cuotas sin interés', <input className={s.input} inputMode="numeric" value={form.cuotas} onChange={(e) => setForm({ ...form, cuotas: e.target.value })} />)}
                {field('Stock', <input className={s.input} inputMode="numeric" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />)}
                {field(
                  'Etiqueta',
                  <select className={s.select} value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value as Form['tag'] })}>
                    <option value="">Ninguna</option>
                    <option value="top">Más vendido</option>
                    <option value="deal">Oferta</option>
                  </select>,
                )}
              </div>
              <label className={s.check}>
                <input type="checkbox" checked={form.freeShipping} onChange={(e) => setForm({ ...form, freeShipping: e.target.checked })} />
                Envío gratis
              </label>
              <label className={s.check}>
                <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                Visible en la tienda
              </label>
            </div>
            <div className={s.mfoot}>
              <button className={s.cancel} onClick={closeModal} disabled={saving || uploading}>
                Cancelar
              </button>
              <button className={s.btn} style={{ width: 'auto', padding: '11px 22px' }} onClick={save} disabled={saving || uploading || !dbReady}>
                {saving ? 'Guardando…' : form.id ? 'Guardar cambios' : 'Crear producto'}
              </button>
            </div>
          </div>
        </div>
      )}
      {confirmId !== null && <div className={s.scrim} onClick={e=>{if(e.target===e.currentTarget&&!deleting)setConfirmId(null);}}><div className={s.modal} role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description" tabIndex={-1} ref={modalRef}>
        <div className={s.mhead}><b id="delete-title">Eliminar producto</b><button className={s.closeButton} aria-label="Cerrar confirmación" disabled={deleting} onClick={()=>setConfirmId(null)}><Icon name="close" /></button></div>
        <div className={s.mbody}><p id="delete-description" className={s.deleteDescription}>¿Querés eliminar <b>{products.find(p=>p.id===confirmId)?.name}</b>? Esta acción no se puede deshacer.</p>{actionError&&<p role="alert" className={s.err}>{actionError}</p>}</div>
        <div className={s.mfoot}><button className={s.cancel} disabled={deleting} onClick={()=>setConfirmId(null)}>Cancelar</button><button className={s.dangerButton} disabled={deleting} onClick={()=>doDelete(confirmId)}>{deleting?'Eliminando…':'Eliminar producto'}</button></div>
      </div></div>}
    </>
  );
}
