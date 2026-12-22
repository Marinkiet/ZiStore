import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "missing-key"
);

export const CATEGORIES = [
  { id: "sneakers", label: "Sneakers" },
  { id: "tshirts", label: "T-Shirts" },
  { id: "socks", label: "Socks" },
  { id: "others", label: "Others" },
] as const;

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string | null;
  image_url: string | null;
  sizes: string[] | null;
  in_stock: boolean;
  created_at: string;
};
