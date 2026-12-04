import { NextResponse, type NextRequest } from 'next/server';

// Gate "proximamente": hasta el 20/12/2026 00:00 ART el publico ve solo el anuncio.
// El duenio entra con ?preview=<secreto> (se guarda en una cookie 1 anio en ese dispositivo).
// Despues del 20/12 se abre solo para todos (no hay que tocar nada).
const LAUNCH = Date.parse('2026-12-20T00:00:00-03:00');
const SECRET = process.env.PREVIEW_SECRET || 'kc7q2z';

export function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // El anuncio y los assets siempre pasan (si no, loop o anuncio sin estilos).
  if (
    pathname.startsWith('/proximamente') ||
    pathname.startsWith('/img') ||
    pathname.startsWith('/api')
  ) {
    return NextResponse.next();
  }

  // El duenio llega con la llave -> guarda la cookie y entra.
  if (searchParams.get('preview') === SECRET) {
    const res = NextResponse.next();
    res.cookies.set('kc_ok', '1', { maxAge: 60 * 60 * 24 * 365, path: '/', sameSite: 'lax' });
    return res;
  }

  const owner = req.cookies.get('kc_ok')?.value === '1';
  if (!owner && Date.now() < LAUNCH) {
    // Rewrite: el visitante ve el anuncio en la misma URL (no lo rebota a otra).
    const url = req.nextUrl.clone();
    url.pathname = '/proximamente';
    url.search = '';
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  // Corre en todo salvo los internos de Next y el favicon.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
