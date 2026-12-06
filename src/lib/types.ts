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
  image: string; // url o ruta /img/*.jpg (foto PRINCIPAL)
  images?: string[]; // fotos SECUNDARIAS; galeria = [image, ...images]
  tag: ProductTag;
  freeShipping: boolean;
  cuotas: number;
  rating: number;
  reviews: number;
  stock: number;
  active: boolean;
  sku?: string;
};

export type CartLine = {
  product: Product;
  qty: number;
};

// Datos que manda el panel admin al crear/editar un producto.
export type ProductInput = {
  name: string;
  brand: string;
  category: string;
  price: number;
  oldPrice: number;
  image: string;
  images?: string[];
  tag: ProductTag;
  freeShipping: boolean;
  cuotas: number;
  stock: number;
  active: boolean;
  sku?: string;
  rating?: number;
  reviews?: number;
};
