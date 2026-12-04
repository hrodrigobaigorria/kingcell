import { NextResponse, type NextRequest } from 'next/server';

// Gate "proximamente": hasta el 20/12/2026 00:00 ART el publico ve solo el anuncio.
// El duenio entra con ?preview=<secreto> (se guarda en una cookie 1 anio en ese dispositivo).
// Despues del 20/12 se abre solo para todos (no hay que tocar nada).
const LAUNCH = Date.parse('2026-12-20T00:00:00-03:00');
const SECRET = process.env.PREVIEW_SECRET || 'kc7q2z';

export function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // El anuncio, la API y CUALQUIER archivo estatico (iconos, imagenes, fuentes...) siempre pasan.
  // Sin esto el middleware reescribiria /icon.svg o /apple-icon.png al anuncio (devolvia HTML, favicon roto).
  if (
    pathname.startsWith('/proximamente') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/admin') || // tiene su propio login, no pasa por el gate "proximamente"
    /\.(ico|svg|png|jpe?g|gif|webp|avif|txt|xml|json|js|css|woff2?|ttf|map)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Ya se abrio -> sin gate, cache normal (ISR).
  if (Date.now() >= LAUNCH) {
    return NextResponse.next();
  }

  // --- periodo gated ---
  // Salida del modo vista: ?salir borra la cookie de duenio y muestra el anuncio
  // (para que el duenio pueda ver lo que ve el publico sin abrir incognito).
  if (searchParams.has('salir')) {
    const url = req.nextUrl.clone();
    url.pathname = '/proximamente';
    url.search = '';
    const out = NextResponse.rewrite(url);
    out.cookies.set('kc_ok', '', { maxAge: 0, path: '/' });
    out.headers.set('Cache-Control', 'no-store, must-revalidate');
    return out;
  }

  // CLAVE: mientras el gate decide por cookie, NO se puede cachear la respuesta en el CDN
  // (si no, un POP sirve la tienda que pidio el duenio a cualquier visitante, y viceversa).
  const hasKey = searchParams.get('preview') === SECRET;
  const owner = hasKey || req.cookies.get('kc_ok')?.value === '1';

  let res: NextResponse;
  if (owner) {
    res = NextResponse.next();
    if (hasKey) {
      res.cookies.set('kc_ok', '1', { maxAge: 60 * 60 * 24 * 365, path: '/', sameSite: 'lax' });
    }
  } else {
    // Rewrite: el visitante ve el anuncio en la misma URL (no lo rebota a otra).
    const url = req.nextUrl.clone();
    url.pathname = '/proximamente';
    url.search = '';
    res = NextResponse.rewrite(url);
  }
  res.headers.set('Cache-Control', 'no-store, must-revalidate');
  return res;
}

export const config = {
  // Corre en todo salvo los internos de Next y el favicon.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
