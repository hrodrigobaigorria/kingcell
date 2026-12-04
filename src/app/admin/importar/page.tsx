import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { supabaseAdmin } from '@/lib/supabase/server';
import { aiEnabled } from '@/lib/ai/openai';
import { CATEGORIES } from '@/lib/data/catalog';
import AdminShell from '@/components/admin/AdminShell';
import ImportWizard from '@/components/admin/ImportWizard';

export const metadata: Metadata = { title: 'Importar productos', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function ImportarPage() {
  if (!isAdmin()) redirect('/admin/login');
  const dbReady = !!supabaseAdmin();
  return (
    <AdminShell>
      <ImportWizard categories={CATEGORIES} dbReady={dbReady} ai={aiEnabled()} />
    </AdminShell>
  );
}
