'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Category, Product } from '@/lib/types';
import { money, discountPct } from '@/lib/format';
import s from '@/app/admin/admin.module.css';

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
};

export default function AdminPanel({
  initial,
  categories,
  dbReady,
}: {
  initial: Product[];
  categories: Category[];
  dbReady: boolean;
}) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initial);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return products;
    return products.filter((p) => (p.name + ' ' + p.brand).toLowerCase().includes(t));
  }, [products, q]);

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
    });
    setFormErr('');
    setOpen(true);
  }

  function closeModal() {
    setOpen(false);
    setForm(null);
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    router.replace('/admin/login');
    router.refresh();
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
    const r = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (r.ok) setProducts((prev) => prev.filter((p) => p.id !== id));
    setConfirmId(null);
  }

  const field = (label: string, el: React.ReactNode) => (
    <label className={s.field}>
      <span>{label}</span>
      {el}
    </label>
  );

  return (
    <div className={s.page}>
      <header className={s.top}>
        <div className={s.brand}>
          <span>Kingcell</span>
          <svg viewBox="0 0 28 28" fill="none">
            <g transform="rotate(14 14 14)">
              <rect x="9" y="3.5" width="12" height="21" rx="3" stroke="currentColor" strokeWidth="2.1" />
              <line x1="12.5" y1="20.3" x2="17.5" y2="20.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            </g>
          </svg>
        </div>
        <div className={s.right}>
          <a className={s.ghost} href="/?preview=kc7q2z" target="_blank" rel="noopener">
            Ver tienda
          </a>
          <button className={s.ghost} onClick={logout}>
            Salir
          </button>
        </div>
      </header>

      <div className={s.container}>
        {!dbReady && (
          <div className={s.notice}>
            La base de datos todavía no está conectada. Estás viendo el panel, pero para guardar productos
            hay que configurar Supabase (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).
          </div>
        )}
        <div className={s.bar}>
          <div>
            <h1>Productos</h1>
            <div className={s.count}>{products.length} en total</div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input
              className={s.search}
              placeholder="Buscar producto…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button className={s.add} onClick={openAdd}>
              + Agregar producto
            </button>
          </div>
        </div>

        <div className={s.tableWrap}>
          <table className={s.table}>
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
                filtered.map((p) => (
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
                      <div style={{ fontWeight: 700 }}>{money(p.price)}</div>
                      {p.oldPrice > p.price && (
                        <div style={{ fontSize: 11.5, color: 'var(--green)' }}>
                          {discountPct(p.price, p.oldPrice)}% OFF
                        </div>
                      )}
                    </td>
                    <td className={s.hidesm}>{p.stock}</td>
                    <td>
                      <span className={`${s.badge} ${p.active ? s.on : s.off}`}>
                        {p.active ? 'Activo' : 'Oculto'}
                      </span>
                      {p.tag === 'top' && <span className={`${s.badge} ${s.tagtop}`} style={{ marginLeft: 6 }}>Top</span>}
                      {p.tag === 'deal' && <span className={`${s.badge} ${s.tagdeal}`} style={{ marginLeft: 6 }}>Oferta</span>}
                    </td>
                    <td>
                      <div className={s.rowacts}>
                        <span className={s.lnk} onClick={() => openEdit(p)}>
                          Editar
                        </span>
                        {confirmId === p.id ? (
                          <>
                            <span className={`${s.lnk} ${s.lnkdel}`} onClick={() => doDelete(p.id)}>
                              Sí, eliminar
                            </span>
                            <span className={s.lnk} onClick={() => setConfirmId(null)}>
                              No
                            </span>
                          </>
                        ) : (
                          <span className={`${s.lnk} ${s.lnkdel}`} onClick={() => setConfirmId(p.id)}>
                            Eliminar
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===== modal alta/edicion ===== */}
      {open && form && (
        <div className={s.scrim} onClick={(e) => e.target === e.currentTarget && closeModal()}>
          <div className={s.modal}>
            <div className={s.mhead}>
              <b>{form.id ? 'Editar producto' : 'Nuevo producto'}</b>
              <span className={s.lnk} onClick={closeModal}>
                Cerrar
              </span>
            </div>
            <div className={s.mbody}>
              {formErr && <p className={s.err}>{formErr}</p>}

              <div className={s.imgrow}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={s.imgprev} src={form.image || '/img/1.jpg'} alt="" />
                <div style={{ flex: 1 }}>
                  <label className={s.lnk} style={{ display: 'inline-block', marginBottom: 6 }}>
                    {uploading ? 'Subiendo…' : 'Subir foto'}
                    <input type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
                  </label>
                  <input
                    className={s.input}
                    placeholder="o pegá una URL de imagen"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                  />
                </div>
              </div>

              {field(
                'Nombre',
                <input className={s.input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />,
              )}
              <div className={s.grid2}>
                {field(
                  'Marca',
                  <input className={s.input} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />,
                )}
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
                {field(
                  'Precio',
                  <input className={s.input} inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />,
                )}
                {field(
                  'Precio anterior (tachado)',
                  <input className={s.input} inputMode="numeric" value={form.oldPrice} onChange={(e) => setForm({ ...form, oldPrice: e.target.value })} />,
                )}
                {field(
                  'Cuotas sin interés',
                  <input className={s.input} inputMode="numeric" value={form.cuotas} onChange={(e) => setForm({ ...form, cuotas: e.target.value })} />,
                )}
                {field(
                  'Stock',
                  <input className={s.input} inputMode="numeric" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />,
                )}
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
              <button className={s.cancel} onClick={closeModal}>
                Cancelar
              </button>
              <button className={s.btn} style={{ width: 'auto', padding: '11px 22px' }} onClick={save} disabled={saving}>
                {saving ? 'Guardando…' : form.id ? 'Guardar cambios' : 'Crear producto'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
