"use client";
import { useEffect, useState } from "react";
import { CATEGORIES, Product } from "@/lib/supabase";
import { sizeLabel } from "@/lib/format";
import Price from "@/components/Price";
import { getProducts, DEMO } from "@/lib/store";
import { useCart } from "@/lib/cart";

function Card({ p }: { p: Product }) {
  const { add } = useCart();
  const sizes = p.sizes ?? [];
  const [size, setSize] = useState(sizes[0] ? sizeLabel(p.category, sizes[0]) : "One size");
  const [added, setAdded] = useState(false);

  return (
    <div className="card">
      {p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" /> : <div className="noimg">No image</div>}
      <div className="card-body">
        <span className="cat">{p.category}</span>
        <h3>{p.name}</h3>
        <p className="muted">{p.description}</p>
        <Price value={p.price} />
        {p.in_stock ? (
          <div className="card-actions">
              {sizes.length > 0 && (
              <select className="card-size" aria-label={`Size for ${p.name}`} value={size} onChange={(e) => setSize(e.target.value)}>
                {sizes.map((s) => <option key={s}>{sizeLabel(p.category, s)}</option>)}
              </select>
            )}
            <button
              className="btn"
              onClick={() => {
                add(p, size);
                setAdded(true);
                setTimeout(() => setAdded(false), 1200);
              }}
            >
              {added ? "Added ✓" : "Add to cart"}
            </button>
            </div>
          ) : (
          <div className="soldout">Sold out</div>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cat, setCat] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const shown = cat === "all" ? products : products.filter((p) => p.category === cat);

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <span className="eyebrow">Move different.</span>
          <h1>Step into<br />your next pair.</h1>
          <p>Fresh sneakers, tees and socks. Order in a minute, pick up or get it delivered.</p>
          <a href="#shop" className="btn btn-light">Shop now</a>
        </div>
        <div className="hero-art">
          <img src="/dummy/sneaker-red.svg" alt="" />
        </div>
      </section>
      <section className="perks">
        <div><b>Delivery or pickup</b><span>Your choice</span></div>
        <div><b>Premium-grade pairs</b><span>Checked by the seller</span></div>
        <div><b>Pay on receipt</b><span>Arranged with the seller</span></div>
      </section>
      <h2 id="shop" className="section-title">Shop</h2>
      <div className="tabs">
        {[{ id: "all", label: "All" }, ...CATEGORIES].map((c) => (
          <button key={c.id} className={cat === c.id ? "tab active" : "tab"} onClick={() => setCat(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      {DEMO && <p className="muted">Demo mode: showing sample products. Connect Supabase (see README) to use the real database.</p>}
      {loading && <p>Loading…</p>}
      {error && <p className="error">Could not load products: {error}</p>}
      {!loading && !error && shown.length === 0 && <p className="muted">Nothing here yet. Check back soon.</p>}
      <div className="grid">{shown.map((p) => <Card key={p.id} p={p} />)}</div>
    </>
  );
}
