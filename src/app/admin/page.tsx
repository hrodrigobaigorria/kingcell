import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { getAllProducts } from '@/lib/admin/store';
import { supabaseAdmin } from '@/lib/supabase/server';
import { CATEGORIES, SEED_PRODUCTS } from '@/lib/data/catalog';
import AdminShell from '@/components/admin/AdminShell';
import Dashboard from '@/components/admin/Dashboard';

export const metadata: Metadata = { title: 'Resumen', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function ResumenPage() {
  if (!isAdmin()) redirect('/admin/login');
  const dbReady = !!supabaseAdmin();
  const products = dbReady ? await getAllProducts() : SEED_PRODUCTS;
  return (
    <AdminShell>
      <Dashboard products={products} categories={CATEGORIES} dbReady={dbReady} />
    </AdminShell>
  );
}
