import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { getAllOrders } from '@/lib/admin/orders';
import { supabaseAdmin } from '@/lib/supabase/server';
import AdminShell from '@/components/admin/AdminShell';
import OrdersAdmin from '@/components/admin/OrdersAdmin';
import s from '@/app/admin/admin.module.css';

export const metadata: Metadata = { title: 'Pedidos', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PedidosPage() {
  if (!isAdmin()) redirect('/admin/login');

  if (!supabaseAdmin()) {
    return (
      <AdminShell>
        <div className={s.card}>
          <div className={s.empty}>Conectá la base de datos para ver los pedidos de la tienda.</div>
        </div>
      </AdminShell>
    );
  }

  const orders = await getAllOrders();
  return (
    <AdminShell>
      <p className={s.pageIntro}>
        Pedidos del checkout de la tienda. Cambiá el estado a medida que preparás y entregás cada uno.
      </p>
      <OrdersAdmin initial={orders} />
    </AdminShell>
  );
}
