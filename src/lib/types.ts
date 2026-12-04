export type Category = {
  id: string;
  name: string;
  icon: string; // id del <symbol> svg
};

export type ProductTag = 'top' | 'deal' | null;

export type Product = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  category: string; // Category.id
  price: number;
  oldPrice: number;
  image: string; // url o ruta /img/*.jpg
  tag: ProductTag;
  freeShipping: boolean;
  cuotas: number;
  rating: number;
  reviews: number;
  stock: number;
};

export type CartLine = {
  product: Product;
  qty: number;
};
