import { supabase, Product } from "./supabase";

// Demo mode: when Supabase is not configured, data lives in this browser's localStorage.
export const DEMO = !process.env.NEXT_PUBLIC_SUPABASE_URL;
export const DEMO_EMAIL = "admin@zistore.com";
export const DEMO_PASSWORD = "ZiStore#Admin2026";

export type OrderItem = { name: string; size: string; qty: number; price: number };
export type Order = {
  id: string;
  customer_name: string;
  phone: string;
  email: string | null;
  method: string;
  location: string;
  notes: string | null;
  items: OrderItem[];
  total: number;
  created_at: string;
};
export type NewProduct = {
  name: string;
  category: string;
  price: number;
  description: string;
  sizes: string[];
  file?: File | null;
};

const shoeSizes = ["5", "6", "7", "8", "9", "10"]; // UK sizes
const clothSizes = ["S", "M", "L", "XL"];
const mk = (id: string, name: string, category: string, price: number, description: string, img: string, sizes: string[]): Product => ({
  id, name, category, price, description, image_url: `/dummy/${img}.svg`, sizes, in_stock: true, created_at: new Date(2026, 0, 1).toISOString(),
});
const DUMMY: Product[] = [
  mk("d1", "Air Runner Red", "sneakers", 1599, "Lightweight everyday runner.", "sneaker-red", shoeSizes),
  mk("d2", "Street Blue Low", "sneakers", 1399, "Classic low-top with cushioned sole.", "sneaker-blue", shoeSizes),
  mk("d3", "Night Black High", "sneakers", 1799, "Bold black with orange accents.", "sneaker-black", shoeSizes),
  mk("d4", "Trail Green", "sneakers", 1699, "Grippy sole for rough paths.", "sneaker-green", shoeSizes),
  mk("d5", "Sunset Orange", "sneakers", 1499, "Bright and comfortable.", "sneaker-orange", shoeSizes),
  mk("d6", "ZiStore Tee Black", "tshirts", 349, "100% cotton t-shirt.", "tshirt-black", clothSizes),
  mk("d7", "ZiStore Tee White", "tshirts", 349, "100% cotton t-shirt.", "tshirt-white", clothSizes),
  mk("d8", "Crew Socks White (3 pack)", "socks", 149, "Soft breathable cotton.", "socks-white", []),
  mk("d9", "Crew Socks Red (3 pack)", "socks", 149, "Soft breathable cotton.", "socks-red", []),
];

const read = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
const demoProducts = () => read<Product[]>("demo_products_v2", DUMMY);
const fileToDataUrl = (f: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
  });

// ---- Auth ----
export async function login(email: string, password: string): Promise<string | null> {
  if (DEMO) {
    if (email.trim().toLowerCase() === DEMO_EMAIL && password === (localStorage.getItem("demo_password") || DEMO_PASSWORD)) {
      localStorage.setItem("demo_admin", "1");
      return null;
    }
    return "Wrong email or password.";
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? error.message : null;
}
export async function changePassword(current: string, next: string): Promise<string | null> {
  if (next.length < 8) return "New password must be at least 8 characters.";
  if (DEMO) {
    const saved = localStorage.getItem("demo_password") || DEMO_PASSWORD;
    if (current !== saved) return "Current password is wrong.";
    localStorage.setItem("demo_password", next);
    return null;
  }
  const { data } = await supabase.auth.getSession();
  const email = data.session?.user.email;
  if (!email) return "You are not logged in.";
  const check = await supabase.auth.signInWithPassword({ email, password: current });
  if (check.error) return "Current password is wrong.";
  const { error } = await supabase.auth.updateUser({ password: next });
  return error ? error.message : null;
}
export async function isLoggedIn(): Promise<boolean> {
  if (DEMO) return localStorage.getItem("demo_admin") === "1";
  return !!(await supabase.auth.getSession()).data.session;
}
export async function logout() {
  if (DEMO) localStorage.removeItem("demo_admin");
  else await supabase.auth.signOut();
}

// ---- Products ----
export async function getProducts(): Promise<Product[]> {
  if (DEMO) return demoProducts();
  const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Product[]) ?? [];
}

export async function addProduct(n: NewProduct) {
  if (DEMO) {
    let image_url: string | null = null;
    if (n.file && n.file.size > 0) image_url = await fileToDataUrl(n.file);
    const p: Product = {
      id: crypto.randomUUID(), name: n.name, category: n.category, price: n.price, description: n.description,
      sizes: n.sizes, image_url, in_stock: true, created_at: new Date().toISOString(),
    };
    try {
      write("demo_products_v2", [p, ...demoProducts()]);
    } catch {
      throw new Error("Browser storage is full. Use a smaller photo.");
    }
    return;
  }
  let image_url: string | null = null;
  if (n.file && n.file.size > 0) {
    const ext = n.file.name.split(".").pop() || "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("products").upload(path, n.file);
    if (up.error) throw new Error(up.error.message);
    image_url = supabase.storage.from("products").getPublicUrl(path).data.publicUrl;
  }
  const { file, ...row } = n;
  const { error } = await supabase.from("products").insert({ ...row, image_url });
  if (error) throw new Error(error.message);
}

export async function setStock(p: Product) {
  if (DEMO) return write("demo_products_v2", demoProducts().map((x) => (x.id === p.id ? { ...x, in_stock: !x.in_stock } : x)));
  await supabase.from("products").update({ in_stock: !p.in_stock }).eq("id", p.id);
}

export async function removeProduct(p: Product) {
  if (DEMO) return write("demo_products_v2", demoProducts().filter((x) => x.id !== p.id));
  const { error } = await supabase.from("products").delete().eq("id", p.id);
  if (error) throw new Error(error.message);
  if (p.image_url?.includes("/storage/v1/")) {
    const file = p.image_url.split("/").pop();
    if (file) await supabase.storage.from("products").remove([file]);
  }
}

// ---- Orders ----
export async function getOrders(): Promise<Order[]> {
  if (DEMO) return read<Order[]>("demo_orders", []);
  const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Order[]) ?? [];
}

export async function removeOrder(id: string) {
  if (DEMO) return write("demo_orders", read<Order[]>("demo_orders", []).filter((o) => o.id !== id));
  await supabase.from("orders").delete().eq("id", id);
}

type OrderPayload = {
  name: string; phone: string; email: string; method: "delivery" | "pickup"; location: string; notes: string;
  items: { id: string; size: string; qty: number }[];
};

/** Returns { error } on failure, or { id } (the order id) on success. */
export async function placeOrder(o: OrderPayload): Promise<{ error?: string; id?: string }> {
  if (DEMO) {
    const prods = demoProducts();
    const items: OrderItem[] = [];
    for (const i of o.items) {
      const p = prods.find((x) => x.id === i.id);
      if (!p || !p.in_stock) return { error: "An item in your cart is no longer available." };
      items.push({ name: p.name, size: i.size, qty: i.qty, price: p.price });
    }
    const order: Order = {
      id: crypto.randomUUID(), customer_name: o.name, phone: o.phone, email: o.email || null, method: o.method,
      location: o.location, notes: o.notes || null, items, total: items.reduce((s, i) => s + i.price * i.qty, 0),
      created_at: new Date().toISOString(),
    };
    write("demo_orders", [order, ...read<Order[]>("demo_orders", [])]);
    return { id: order.id };
  }
  const res = await fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(o) });
  const data = await res.json().catch(() => ({}));
  return res.ok ? { id: data.id } : { error: data.error || "Could not place order" };
}

// ---- Store name ----
export const DEFAULT_NAME = process.env.NEXT_PUBLIC_SHOP_NAME || "ZiStore";

export async function getStoreName(): Promise<string> {
  if (DEMO) return localStorage.getItem("demo_store_name") || DEFAULT_NAME;
  const { data } = await supabase.from("settings").select("value").eq("key", "store_name").maybeSingle();
  return data?.value || DEFAULT_NAME;
}

/** Returns an error message, or null on success. */
export async function setStoreName(name: string): Promise<string | null> {
  const clean = name.trim().slice(0, 40);
  if (!clean) return "Store name can't be empty.";
  if (DEMO) localStorage.setItem("demo_store_name", clean);
  else {
    const { error } = await supabase.from("settings").upsert({ key: "store_name", value: clean });
    if (error) return error.message;
  }
  window.dispatchEvent(new CustomEvent("storename", { detail: clean }));
  return null;
}
