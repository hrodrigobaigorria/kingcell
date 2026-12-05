'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Product, CartLine } from '@/lib/types';
import { type Coupon, computeDiscount } from '@/lib/store/coupon-calc';

type Toast = { msg: string; n: number };

type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  coupon: Coupon | null;
  discount: number;
  total: number;
  applyCoupon: (c: Coupon) => void;
  removeCoupon: () => void;
  add: (p: Product) => void;
  setQty: (id: number, delta: number) => void;
  remove: (id: number) => void;
  clear: () => void;
  open: boolean;
  openCart: () => void;
  closeCart: () => void;
  toast: Toast | null;
  notify: (msg: string) => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = 'kc_cart_v1';
const COUPON_KEY = 'kc_coupon_v1';

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const notify = useCallback(
    (msg: string) => setToast((t) => ({ msg, n: (t?.n ?? 0) + 1 })),
    [],
  );

  // cargar del localStorage al montar
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLines(JSON.parse(raw));
      const rawC = localStorage.getItem(COUPON_KEY);
      if (rawC) setCoupon(JSON.parse(rawC));
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  // persistir ante cada cambio (una vez cargado, para no pisar con [])
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
      if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      /* ignore */
    }
  }, [lines, coupon, loaded]);

  const applyCoupon = useCallback((c: Coupon) => setCoupon(c), []);
  const removeCoupon = useCallback(() => setCoupon(null), []);

  const add = useCallback(
    (p: Product) => {
      setLines((prev) => {
        const i = prev.findIndex((l) => l.product.id === p.id);
        if (i >= 0) {
          const next = [...prev];
          next[i] = { ...next[i], qty: next[i].qty + 1 };
          return next;
        }
        return [...prev, { product: p, qty: 1 }];
      });
      notify('Agregado al carrito');
    },
    [notify],
  );

  const setQty = useCallback((id: number, delta: number) => {
    setLines((prev) =>
      prev.flatMap((l) => {
        if (l.product.id !== id) return [l];
        const q = l.qty + delta;
        return q <= 0 ? [] : [{ ...l, qty: q }];
      }),
    );
  }, []);

  const remove = useCallback(
    (id: number) => setLines((prev) => prev.filter((l) => l.product.id !== id)),
    [],
  );
  const clear = useCallback(() => {
    setLines([]);
    setCoupon(null);
  }, []);

  const count = lines.reduce((a, l) => a + l.qty, 0);
  const subtotal = lines.reduce((a, l) => a + l.product.price * l.qty, 0);
  const discount = coupon ? computeDiscount(coupon, subtotal, lines) : 0;
  const total = Math.max(0, subtotal - discount);

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      count,
      subtotal,
      coupon,
      discount,
      total,
      applyCoupon,
      removeCoupon,
      add,
      setQty,
      remove,
      clear,
      open,
      openCart: () => setOpen(true),
      closeCart: () => setOpen(false),
      toast,
      notify,
    }),
    [lines, count, subtotal, coupon, discount, total, applyCoupon, removeCoupon, add, setQty, remove, clear, open, toast, notify],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart debe usarse dentro de <CartProvider>');
  return c;
}
