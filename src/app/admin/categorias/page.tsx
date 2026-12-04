import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { getAllProducts } from '@/lib/admin/store';
import { supabaseAdmin } from '@/lib/supabase/server';
import { CATEGORIES, SEED_PRODUCTS } from '@/lib/data/catalog';
import { money } from '@/lib/format';
import AdminShell from '@/components/admin/AdminShell';
import s from '@/app/admin/admin.module.css';

export const metadata: Metadata = { title: 'Categorías', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function CategoriasPage() {
  if (!isAdmin()) redirect('/admin/login');
  const dbReady = !!supabaseAdmin();
  const products = dbReady ? await getAllProducts() : SEED_PRODUCTS;

  const rows = CATEGORIES.map((c) => {
    const list = products.filter((p) => p.category === c.id);
    const active = list.filter((p) => p.active).length;
    const value = list.reduce((a, p) => a + p.price * p.stock, 0);
    return { ...c, total: list.length, active, value };
  });

  return (
    <AdminShell>
      <p style={{ color: 'var(--ink2)', fontSize: 14, margin: '0 0 18px' }}>
        Las categorías de la tienda. Cada producto se asigna a una desde su ficha.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 16 }}>
        {rows.map((c) => (
          <div className={s.card} key={c.id}>
            <div style={{ fontSize: 16, fontWeight: 750, marginBottom: 10 }}>{c.name}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: 'var(--ink2)', padding: '4px 0' }}>
              <span>Productos</span>
              <b style={{ color: 'var(--ink)' }}>{c.total}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: 'var(--ink2)', padding: '4px 0' }}>
              <span>Activos</span>
              <b style={{ color: 'var(--ink)' }}>{c.active}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: 'var(--ink2)', padding: '4px 0' }}>
              <span>Inventario</span>
              <b style={{ color: 'var(--ink)' }}>{money(c.value)}</b>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
