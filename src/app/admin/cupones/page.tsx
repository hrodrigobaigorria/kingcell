import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { listCoupons } from '@/lib/admin/coupons';
import { supabaseAdmin } from '@/lib/supabase/server';
import { CATEGORIES } from '@/lib/data/catalog';
import AdminShell from '@/components/admin/AdminShell';
import CouponsAdmin from '@/components/admin/CouponsAdmin';
import s from '@/app/admin/admin.module.css';

export const metadata: Metadata = { title: 'Cupones', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function CuponesPage() {
  if (!isAdmin()) redirect('/admin/login');

  if (!supabaseAdmin()) {
    return (
      <AdminShell>
        <div className={s.card}>
          <div className={s.empty}>Conectá la base de datos para crear cupones de descuento.</div>
        </div>
      </AdminShell>
    );
  }

  const coupons = await listCoupons();
  return (
    <AdminShell>
      <p className={s.pageIntro}>
        Cupones de descuento. El cliente los aplica en el carrito; el descuento se valida en el servidor al confirmar el pedido.
      </p>
      <CouponsAdmin initial={coupons} categories={CATEGORIES} />
    </AdminShell>
  );
}
