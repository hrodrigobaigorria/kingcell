import { getProducts, getCategories } from '@/lib/products';
import Storefront from '@/components/Storefront';

// Dinamica (no cacheada): necesario mientras el gate "proximamente" decide por cookie,
// para evitar que el CDN sirva la variante equivocada (tienda vs anuncio) segun el POP.
// Tras el lanzamiento se puede volver a ISR (export const revalidate = 60) para mas perf.
export const dynamic = 'force-dynamic';

export default async function Home() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return <Storefront products={products} categories={categories} />;
}
