import type { Category, Product, ProductTag } from '@/lib/types';
import { slugify } from '@/lib/format';

export const CATEGORIES: Category[] = [
  { id: 'celulares', name: 'Celulares', icon: 'ic-phone' },
  { id: 'accesorios', name: 'Accesorios', icon: 'ic-case' },
  { id: 'audio', name: 'Audio', icon: 'ic-headphones' },
  { id: 'smartwatch', name: 'Smartwatch', icon: 'ic-watch' },
  { id: 'tablets', name: 'Tablets', icon: 'ic-tablet' },
  { id: 'electronica', name: 'Electrónica', icon: 'ic-laptop' },
  { id: 'cargadores', name: 'Cargadores', icon: 'ic-charger' },
  { id: 'parlantes', name: 'Parlantes', icon: 'ic-speaker' },
];

type Seed = {
  name: string;
  brand: string;
  cat: string;
  price: number;
  old: number;
  tag?: ProductTag;
  ship?: boolean;
  cuotas?: number;
};

let ID = 0;
const P = (o: Seed): Product => {
  const id = ++ID;
  // deterministas (SSR estable): varian por id pero no cambian entre renders.
  const rating = +(4.3 + ((id * 37) % 60) / 100).toFixed(1);
  const reviews = 50 + ((id * 613) % 2550);
  return {
    id,
    slug: slugify(o.name),
    name: o.name,
    brand: o.brand,
    category: o.cat,
    price: o.price,
    oldPrice: o.old,
    image: ({
      'iPhone 15 Pro 256GB Titanio Natural': '/img/products/iphone-15-pro-natural.png',
      'Samsung Galaxy S24 Ultra 512GB': '/img/products/galaxy-s24-ultra.png',
      'Auriculares inalámbricos AirPods Pro 2': '/img/products/airpods-pro-2.png',
      'Parlante portátil JBL Flip 6 Bluetooth': '/img/products/jbl-flip-6.png',
    } as Record<string, string>)[o.name] || `/img/${id}.jpg`,
    tag: o.tag ?? null,
    freeShipping: o.ship ?? true,
    cuotas: o.cuotas ?? 12,
    rating,
    reviews,
    stock: 10,
    active: true,
  };
};

export const SEED_PRODUCTS: Product[] = [
  P({ name: 'iPhone 15 Pro 256GB Titanio Natural', brand: 'Apple', cat: 'celulares', price: 1799999, old: 2299999, tag: 'top' }),
  P({ name: 'Samsung Galaxy S24 Ultra 512GB', brand: 'Samsung', cat: 'celulares', price: 1599999, old: 1999999, tag: 'top' }),
  P({ name: 'Xiaomi Redmi Note 13 Pro 256GB', brand: 'Xiaomi', cat: 'celulares', price: 489999, old: 629999, tag: 'deal' }),
  P({ name: 'Motorola Edge 50 Fusion 256GB', brand: 'Motorola', cat: 'celulares', price: 529999, old: 699999 }),
  P({ name: 'iPhone 14 128GB Medianoche', brand: 'Apple', cat: 'celulares', price: 1149999, old: 1399999 }),
  P({ name: 'Samsung Galaxy A55 5G 256GB', brand: 'Samsung', cat: 'celulares', price: 549999, old: 699999, tag: 'deal' }),
  P({ name: 'Auriculares inalámbricos AirPods Pro 2', brand: 'Apple', cat: 'audio', price: 389999, old: 489999, tag: 'top' }),
  P({ name: 'Auriculares Samsung Galaxy Buds2 Pro', brand: 'Samsung', cat: 'audio', price: 199999, old: 279999, tag: 'deal' }),
  P({ name: 'Auriculares Bluetooth JBL Tune 520BT', brand: 'JBL', cat: 'audio', price: 64999, old: 89999 }),
  P({ name: 'Parlante portátil JBL Flip 6 Bluetooth', brand: 'JBL', cat: 'parlantes', price: 139999, old: 179999, tag: 'deal' }),
  P({ name: 'Parlante Bose SoundLink Flex', brand: 'Bose', cat: 'parlantes', price: 229999, old: 289999 }),
  P({ name: 'Smartwatch Apple Watch Series 9 45mm', brand: 'Apple', cat: 'smartwatch', price: 649999, old: 799999, tag: 'top' }),
  P({ name: 'Smartwatch Samsung Galaxy Watch6 44mm', brand: 'Samsung', cat: 'smartwatch', price: 349999, old: 449999, tag: 'deal' }),
  P({ name: 'Smartwatch Xiaomi Watch 2 Pro', brand: 'Xiaomi', cat: 'smartwatch', price: 189999, old: 239999 }),
  P({ name: 'Tablet Samsung Galaxy Tab S9 FE 128GB', brand: 'Samsung', cat: 'tablets', price: 699999, old: 849999 }),
  P({ name: 'iPad 10ma Generación 64GB WiFi', brand: 'Apple', cat: 'tablets', price: 799999, old: 949999, tag: 'top' }),
  P({ name: 'Tablet Lenovo Tab M11 128GB', brand: 'Lenovo', cat: 'tablets', price: 329999, old: 429999, tag: 'deal' }),
  P({ name: 'Notebook Lenovo IdeaPad 3 i5 16GB 512GB', brand: 'Lenovo', cat: 'electronica', price: 999999, old: 1299999, tag: 'deal' }),
  P({ name: 'Monitor Gamer Samsung Odyssey 27" 165Hz', brand: 'Samsung', cat: 'electronica', price: 459999, old: 589999 }),
  P({ name: 'Cargador Apple USB-C 20W original', brand: 'Apple', cat: 'cargadores', price: 34999, old: 49999, cuotas: 6 }),
  P({ name: 'Cargador Samsung Super Fast 45W', brand: 'Samsung', cat: 'cargadores', price: 29999, old: 44999, tag: 'deal', cuotas: 6 }),
  P({ name: 'Power Bank Anker 20000mAh 22.5W', brand: 'Anker', cat: 'cargadores', price: 69999, old: 99999, tag: 'deal' }),
  P({ name: 'Cable USB-C a USB-C 2m carga rápida', brand: 'Baseus', cat: 'accesorios', price: 12999, old: 19999, ship: false, cuotas: 3 }),
  P({ name: 'Funda silicona iPhone 15 con MagSafe', brand: 'Spigen', cat: 'accesorios', price: 18999, old: 29999, cuotas: 3 }),
  P({ name: 'Vidrio templado 9H iPhone (pack x2)', brand: 'Genérico', cat: 'accesorios', price: 7999, old: 13999, ship: false, cuotas: 3, tag: 'deal' }),
  P({ name: 'Funda antishock Samsung Galaxy S24', brand: 'Spigen', cat: 'accesorios', price: 21999, old: 32999, cuotas: 3 }),
  P({ name: 'Soporte auto magnético para celular', brand: 'Baseus', cat: 'accesorios', price: 15999, old: 24999, ship: false, cuotas: 3 }),
  P({ name: 'Auriculares in-ear gamer con micrófono', brand: 'Redragon', cat: 'audio', price: 24999, old: 39999, tag: 'deal', cuotas: 6 }),
];
