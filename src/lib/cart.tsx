"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Product } from "./supabase";

export type CartItem = { product: Product; size: string; qty: number };

type Ctx = {
  items: CartItem[];
  add: (p: Product, size: string) => void;
  remove: (id: string, size: string) => void;
  setQty: (id: string, size: string, qty: number) => void;
  clear: () => void;
  total: number;
  count: number;
};

const CartContext = createContext<Ctx>(null as unknown as Ctx);
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem("cart_v2") || "[]"));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem("cart_v2", JSON.stringify(items));
  }, [items, loaded]);

  const same = (i: CartItem, id: string, size: string) => i.product.id === id && i.size === size;

  const value: Ctx = {
    items,
    add: (p, size) =>
      setItems((cur) =>
        cur.some((i) => same(i, p.id, size))
          ? cur.map((i) => (same(i, p.id, size) ? { ...i, qty: i.qty + 1 } : i))
          : [...cur, { product: p, size, qty: 1 }]
      ),
    remove: (id, size) => setItems((cur) => cur.filter((i) => !same(i, id, size))),
    setQty: (id, size, qty) =>
      setItems((cur) =>
        qty < 1 ? cur.filter((i) => !same(i, id, size)) : cur.map((i) => (same(i, id, size) ? { ...i, qty } : i))
      ),
    clear: () => setItems([]),
    total: items.reduce((s, i) => s + i.product.price * i.qty, 0),
    count: items.reduce((s, i) => s + i.qty, 0),
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
