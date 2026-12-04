import { getProducts, getCategories } from '@/lib/products';
import Storefront from '@/components/Storefront';

// ISR: regenera la home cada 60s (refleja cambios del panel admin sin rebuild).
export const revalidate = 60;

export default async function Home() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return <Storefront products={products} categories={categories} />;
}
