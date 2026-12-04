export const money = (n: number) => '$ ' + Math.round(n).toLocaleString('es-AR');

export const discountPct = (price: number, oldPrice: number) =>
  oldPrice > 0 ? Math.round((1 - price / oldPrice) * 100) : 0;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '') // saca acentos (e + tilde -> e)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const stars = (r: number) => {
  const f = Math.round(r);
  return '★★★★★'.slice(0, f) + '☆☆☆☆☆'.slice(0, 5 - f);
};
