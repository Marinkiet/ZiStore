import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const name = str(body.name, 100);
  const phone = str(body.phone, 40);
  const email = str(body.email, 120);
  const location = str(body.location, 250);
  const notes = str(body.notes, 500);
  const method = body.method === "pickup" ? "pickup" : body.method === "delivery" ? "delivery" : "";
  const rawItems: { id: string; size: string; qty: number }[] = Array.isArray(body.items)
    ? body.items.slice(0, 50).map((i: any) => ({ id: str(i?.id, 64), size: str(i?.size, 20), qty: Math.floor(Number(i?.qty)) }))
    : [];

  if (!name || !phone || !location || !method) {
    return NextResponse.json({ error: "Please fill in name, phone and location." }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Email looks invalid." }, { status: 400 });
  }
  if (rawItems.length === 0 || rawItems.some((i) => !i.id || !(i.qty >= 1 && i.qty <= 20))) {
    return NextResponse.json({ error: "Your cart is invalid." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "Server is not configured yet." }, { status: 500 });
  }
  const db = createClient(url, key);

  // Prices come from the database, never from the browser.
  const { data: products, error: pErr } = await db
    .from("products")
    .select("id,name,price,in_stock")
    .in("id", rawItems.map((i) => i.id));
  if (pErr) return NextResponse.json({ error: "Could not verify products." }, { status: 500 });

  const lines = [];
  for (const i of rawItems) {
    const p = products?.find((x) => x.id === i.id);
    if (!p || !p.in_stock) {
      return NextResponse.json({ error: "An item in your cart is no longer available." }, { status: 409 });
    }
    lines.push({ id: p.id, name: p.name as string, size: i.size, qty: i.qty, price: Number(p.price) });
  }
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);

  const { data: order, error: oErr } = await db
    .from("orders")
    .insert({ customer_name: name, phone, email: email || null, method, location, notes: notes || null, items: lines, total })
    .select("id")
    .single();
  if (oErr) return NextResponse.json({ error: "Could not save your order." }, { status: 500 });

  return NextResponse.json({ ok: true, id: order.id });
}
