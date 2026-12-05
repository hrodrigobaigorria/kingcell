import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getProductBySlug } from '@/lib/products';
import { money, discountPct, stars } from '@/lib/format';
import { CATEGORIES } from '@/lib/data/catalog';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import AddToCart from '@/components/store/AddToCart';
import FavoriteButton from '@/components/store/FavoriteButton';
import { getServerUser } from '@/lib/supabase/auth';
import { getFavoriteIds } from '@/lib/store/account';
import s from '@/components/store/store.module.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProductBySlug(params.slug);
  if (!p) return { title: 'Producto no encontrado' };
  return {
    title: p.name,
    description: `${p.name} al mejor precio en Kingcell. ${money(p.price)}, ${p.cuotas} cuotas sin interés${p.freeShipping ? ', envío gratis' : ''}.`,
    openGraph: { title: p.name, images: p.image ? [{ url: p.image }] : [] },
  };
}

const spec = (text: string) => (
  <li>
    <svg viewBox="0 0 24 24" fill="none">
      <path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    {text}
  </li>
);

export default async function ProductoPage({ params }: { params: { slug: string } }) {
  const p = await getProductBySlug(params.slug);
  if (!p) notFound();
  const off = discountPct(p.price, p.oldPrice);
  const catName = CATEGORIES.find((c) => c.id === p.category)?.name || p.category;

  const user = await getServerUser().catch(() => null);
  const favIds = user ? await getFavoriteIds(user.id).catch(() => []) : [];

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    image: p.image ? [p.image] : undefined,
    brand: { '@type': 'Brand', name: p.brand },
    offers: {
      '@type': 'Offer',
      price: p.price,
      priceCurrency: 'ARS',
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    aggregateRating:
      p.reviews > 0 ? { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviews } : undefined,
  };

  return (
    <>
      <StoreHeader />
      <main className={s.wrap}>
        <Link href="/" className={s.back}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Volver a la tienda
        </Link>
        <div className={s.pd}>
          <div className={s.pdImg}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.image ? <img src={p.image} alt={p.name} /> : null}
          </div>
          <div>
            <div className={s.pdBrand}>
              {p.brand} · {catName}
            </div>
            <h1 className={s.pdTitle}>{p.name}</h1>
            <div className={s.pdRating}>
              <span className={s.st}>{stars(p.rating)}</span> {p.rating.toFixed(1)} ·{' '}
              {p.reviews.toLocaleString('es-AR')} opiniones
            </div>
            {off > 0 && <div className={s.pdOld}>{money(p.oldPrice)}</div>}
            <div className={s.pdPrice}>
              {money(p.price)}
              {off > 0 && <span className={s.pdOff}>{off}% OFF</span>}
            </div>
            <div className={s.pdCuotas}>
              <b>{p.cuotas} cuotas sin interés</b> de {money(p.price / p.cuotas)}
            </div>
            <AddToCart product={p} />
            <FavoriteButton productId={p.id} initial={favIds.includes(p.id)} loggedIn={!!user} />
            <ul className={s.pdSpecs}>
              {p.freeShipping && spec('Envío gratis, llega en el día en CABA y GBA')}
              {spec('Garantía oficial 12 meses')}
              {spec('Devolución gratis dentro de 30 días')}
              {spec('Producto nuevo, sellado y original')}
              {p.stock > 0 && p.stock <= 5 && (
                <li>
                  <span className={s.pdSold}>¡Quedan solo {p.stock} unidades!</span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </main>
      <StoreFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  );
}
