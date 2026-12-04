import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { getAllProducts } from '@/lib/admin/store';
import { supabaseAdmin } from '@/lib/supabase/server';
import { CATEGORIES } from '@/lib/data/catalog';
import AdminPanel from '@/components/admin/AdminPanel';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!isAdmin()) redirect('/admin/login');
  const dbReady = !!supabaseAdmin();
  const products = dbReady ? await getAllProducts() : [];
  return <AdminPanel initial={products} categories={CATEGORIES} dbReady={dbReady} />;
}
