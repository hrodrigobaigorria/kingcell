import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { getAllProducts } from '@/lib/admin/store';
import { supabaseAdmin } from '@/lib/supabase/server';
import { CATEGORIES, SEED_PRODUCTS } from '@/lib/data/catalog';
import AdminShell from '@/components/admin/AdminShell';
import AdminPanel from '@/components/admin/AdminPanel';

export const metadata: Metadata = { title: 'Productos', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function ProductosPage({ searchParams }: { searchParams?: { stock?: string; buscar?: string; nuevo?: string } }) {
  if (!isAdmin()) redirect('/admin/login');
  const dbReady = !!supabaseAdmin();
  const products = dbReady ? await getAllProducts() : SEED_PRODUCTS;
  return (
    <AdminShell>
      <AdminPanel initial={products} categories={CATEGORIES} dbReady={dbReady} initialStock={searchParams?.stock} initialQuery={searchParams?.buscar} createOnLoad={searchParams?.nuevo === '1'} />
    </AdminShell>
  );
}
