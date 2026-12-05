import type { MetadataRoute } from 'next';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://kingcell.tech';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/cuenta', '/checkout', '/carrito', '/pago'] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
