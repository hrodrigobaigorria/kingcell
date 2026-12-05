import type { MetadataRoute } from 'next';
import { getProducts } from '@/lib/products';

export const dynamic = 'force-dynamic';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://kingcell.tech';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts().catch(() => []);
  const base: MetadataRoute.Sitemap = [
    { url: SITE, priority: 1 },
    { url: `${SITE}/terminos`, priority: 0.3 },
    { url: `${SITE}/privacidad`, priority: 0.3 },
    { url: `${SITE}/arrepentimiento`, priority: 0.3 },
    { url: `${SITE}/libro-de-quejas`, priority: 0.3 },
  ];
  const prods: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE}/producto/${p.slug}`,
    priority: 0.7,
  }));
  return [...base, ...prods];
}
