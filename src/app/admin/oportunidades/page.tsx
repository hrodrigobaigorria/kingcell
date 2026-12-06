import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { listOpportunities } from '@/lib/import/opportunities';
import { aiEnabled } from '@/lib/ai/openai';
import AdminShell from '@/components/admin/AdminShell';
import OpportunitiesAdmin from '@/components/admin/OpportunitiesAdmin';

export const metadata: Metadata = { title: 'Oportunidades', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function OportunidadesPage() {
  if (!isAdmin()) redirect('/admin/login');
  const items = await listOpportunities().catch(() => []);
  return (
    <AdminShell>
      <OpportunitiesAdmin initial={items} aiOn={aiEnabled()} />
    </AdminShell>
  );
}
