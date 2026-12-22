// Creates the seller (admin) login and adds dummy products.
// Usage: npm run seed   (reads .env.local)
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 8) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 characters) in .env.local before seeding.");
  process.exit(1);
}

const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

// Admin user
const { error: createErr } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (createErr) {
  if (/already|registered|exists/i.test(createErr.message)) {
    const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
    const user = data?.users.find((u) => u.email === email);
    if (user) await db.auth.admin.updateUserById(user.id, { password });
    console.log("Admin already existed, password reset.");
  } else {
    console.error("Could not create admin:", createErr.message);
    process.exit(1);
  }
} else {
  console.log("Admin created.");
}
console.log(`  Login: ${email}`);

// Default store name (kept if already set)
await db.from("settings").upsert({ key: "store_name", value: "ZiStore" }, { onConflict: "key", ignoreDuplicates: true });

// Dummy products (only if the table is empty)
const { count, error: cErr } = await db.from("products").select("*", { count: "exact", head: true });
if (cErr) {
  console.error("Could not read products. Did you run supabase/schema.sql?", cErr.message);
  process.exit(1);
}
if (count === 0) {
  const shoeSizes = ["5", "6", "7", "8", "9", "10"]; // UK sizes
  const p = (name, category, price, description, img, sizes = []) => ({
    name, category, price, description, image_url: `/dummy/${img}.svg`, sizes,
  });
  const { error } = await db.from("products").insert([
    p("Air Runner Red", "sneakers", 1599, "Lightweight everyday runner.", "sneaker-red", shoeSizes),
    p("Street Blue Low", "sneakers", 1399, "Classic low-top with cushioned sole.", "sneaker-blue", shoeSizes),
    p("Night Black High", "sneakers", 1799, "Bold black with orange accents.", "sneaker-black", shoeSizes),
    p("Trail Green", "sneakers", 1699, "Grippy sole for rough paths.", "sneaker-green", shoeSizes),
    p("Sunset Orange", "sneakers", 1499, "Bright and comfortable.", "sneaker-orange", shoeSizes),
    p("ZiStore Tee Black", "tshirts", 349, "100% cotton t-shirt.", "tshirt-black", ["S", "M", "L", "XL"]),
    p("ZiStore Tee White", "tshirts", 349, "100% cotton t-shirt.", "tshirt-white", ["S", "M", "L", "XL"]),
    p("Crew Socks White (3 pack)", "socks", 149, "Soft breathable cotton.", "socks-white"),
    p("Crew Socks Red (3 pack)", "socks", 149, "Soft breathable cotton.", "socks-red"),
  ]);
  if (error) {
    console.error("Could not add products:", error.message);
    process.exit(1);
  }
  console.log("Added 9 dummy products.");
} else {
  console.log("Products already exist, skipped dummy products.");
}
