"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { CATEGORIES, Product } from "@/lib/supabase";
import { zar, usd, orderNumber, sizeLabel, ADULT_SIZES, KIDS_SIZES, CLOTHING_SIZES, OTHER_SIZES } from "@/lib/format";
import * as store from "@/lib/store";
import type { Order } from "@/lib/store";

function Login({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const err = await store.login(String(f.get("email")), String(f.get("password")));
    if (err) setError(err);
    else onDone();
  }
  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>Seller login</h2>
      {store.DEMO && (
        <p className="muted">
          Demo mode login:<br />
          <b>{store.DEMO_EMAIL}</b><br />
          <b>{store.DEMO_PASSWORD}</b>
        </p>
      )}
      <label>Email<input name="email" type="email" required defaultValue={store.DEMO ? store.DEMO_EMAIL : ""} /></label>
      <label>Password<input name="password" type="password" required /></label>
      {error && <p className="error">{error}</p>}
      <button className="btn">Log in</button>
    </form>
  );
}

/** Dropdown to add sizes, shown as removable chips. Sneakers: adult UK 3 and up, plus kids sizes. */
function SizePicker({ category, value, onChange }: { category: string; value: string[]; onChange: (v: string[]) => void }) {
  const groups: { label: string; sizes: string[] }[] =
    category === "sneakers"
      ? [
          { label: "Adult (UK 3 and up)", sizes: ADULT_SIZES },
          { label: "Kids / Youth", sizes: KIDS_SIZES },
        ]
      : category === "tshirts"
      ? [{ label: "Sizes", sizes: CLOTHING_SIZES }]
      : [{ label: "Sizes", sizes: OTHER_SIZES }];
  const order = groups.flatMap((g) => g.sizes);
  const add = (s: string) => s && onChange([...value, s].sort((a, b) => order.indexOf(a) - order.indexOf(b)));

  return (
    <div className="size-picker">
      <span className="label-text">Sizes</span>
      <select value="" onChange={(e) => add(e.target.value)}>
        <option value="">Add a size…</option>
        {groups.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.sizes.filter((s) => !value.includes(s)).map((s) => (
              <option key={s} value={s}>{sizeLabel(category, s)}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="chips">
        {value.length === 0 && <span className="muted">No sizes added yet.</span>}
        {value.map((s) => (
          <button type="button" className="chip" key={s} onClick={() => onChange(value.filter((x) => x !== s))} title="Remove">
            {category === "sneakers" ? `UK ${s}` : s} ×
          </button>
        ))}
      </div>
    </div>
  );
}

function Settings() {
  const [name, setName] = useState("");
  const [nameMsg, setNameMsg] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwOk, setPwOk] = useState(false);

  useEffect(() => { store.getStoreName().then(setName); }, []);

  async function saveName(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const err = await store.setStoreName(name);
    setNameMsg(err ?? "Saved ✓");
  }
  async function savePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("next") !== f.get("confirm")) { setPwOk(false); return setPwMsg("New passwords do not match."); }
    const err = await store.changePassword(String(f.get("current")), String(f.get("next")));
    setPwOk(!err);
    setPwMsg(err ?? "Password updated ✓");
    if (!err) form.reset();
  }

  return (
    <div className="two-col">
      <form className="panel" onSubmit={saveName}>
        <h2>Store name</h2>
        <label>Name shown on the website<input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required /></label>
        {nameMsg && <p className={nameMsg.includes("✓") ? "muted" : "error"}>{nameMsg}</p>}
        <button className="btn">Save name</button>
      </form>
      <form className="panel" onSubmit={savePassword}>
        <h2>Change password</h2>
        <label>Current password<input name="current" type="password" required autoComplete="current-password" /></label>
        <label>New password (min 8 characters)<input name="next" type="password" required minLength={8} autoComplete="new-password" /></label>
        <label>Confirm new password<input name="confirm" type="password" required minLength={8} autoComplete="new-password" /></label>
        {pwMsg && <p className={pwOk ? "muted" : "error"}>{pwMsg}</p>}
        <button className="btn">Update password</button>
      </form>
    </div>
  );
}

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<"products" | "orders" | "settings">("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("sneakers");
  const [sizes, setSizes] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      const [p, o] = await Promise.all([store.getProducts(), store.getOrders()]);
      setProducts(p);
      setOrders(o);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function addProduct(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    setError("");
    try {
      await store.addProduct({
        name: String(f.get("name")),
        category: String(f.get("category")),
        price: Number(f.get("price")),
        description: String(f.get("description") || ""),
        sizes,
        file: f.get("image") as File,
      });
      form.reset();
      setCategory("sneakers");
      setSizes([]);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleStock(p: Product) {
    await store.setStock(p);
    load();
  }

  async function removeProduct(p: Product) {
    if (!confirm(`Remove "${p.name}"?`)) return;
    try {
      await store.removeProduct(p);
    } catch (err) {
      return setError((err as Error).message);
    }
    load();
  }

  async function removeOrder(o: Order) {
    if (!confirm("Delete this order?")) return;
    await store.removeOrder(o.id);
    load();
  }

  return (
    <>
      <div className="admin-toolbar">
        <div className="tabs admin-tabs">
          <button className={tab === "products" ? "tab active" : "tab"} onClick={() => setTab("products")}>Products</button>
          <button className={tab === "orders" ? "tab active" : "tab"} onClick={() => setTab("orders")}>
            Orders ({orders.length})
          </button>
          <button className={tab === "settings" ? "tab active" : "tab"} onClick={() => setTab("settings")}>Settings</button>
        </div>
        <button type="button" className="link admin-logout" onClick={async () => { await store.logout(); onLogout(); }}>Log out</button>
      </div>
      {error && <p className="error">{error}</p>}

      {tab === "products" && (
        <div className="two-col">
          <form className="panel" onSubmit={addProduct}>
            <h2>Add product</h2>
            <label>Name<input name="name" required /></label>
            <label>
              Category
              <select name="category" value={category} onChange={(e) => { setCategory(e.target.value); setSizes([]); }}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
            </label>
            <label>Price in ZAR (USD is calculated)<input name="price" type="number" step="0.01" min="0" required /></label>
            <SizePicker category={category} value={sizes} onChange={setSizes} />
            <label>Description<textarea name="description" rows={2} /></label>
            <label>Photo<input name="image" type="file" accept="image/*" /></label>
            <button className="btn" disabled={busy}>{busy ? "Saving…" : "Post product"}</button>
          </form>
          <div className="panel">
            <h2>Listed products ({products.length})</h2>
            {products.map((p) => (
              <div className="admin-product-row" key={p.id}>
                {p.image_url ? <img src={p.image_url} alt={p.name} className="thumb" loading="lazy" /> : <div className="thumb" />}
                <div className="admin-product-meta">
                  <strong>{p.name}</strong>
                  <div className="muted">{p.category} · {zar(p.price)} ({usd(p.price)}){p.in_stock ? "" : " · SOLD OUT"}</div>
                </div>
                <div className="admin-product-actions">
                  <button type="button" className="link" onClick={() => toggleStock(p)}>{p.in_stock ? "Mark sold out" : "Mark in stock"}</button>
                  <button type="button" className="link danger" onClick={() => removeProduct(p)}>Remove</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "settings" && <Settings />}

      {tab === "orders" && (
        <div className="panel">
          {orders.length === 0 && <p className="muted">No orders yet.</p>}
          {orders.map((o) => (
            <div className="order" key={o.id}>
              <div className="row order-head">
                <strong>#{orderNumber(o.id)} · {o.customer_name}</strong>
                <span className="muted">{new Date(o.created_at).toLocaleString()}</span>
              </div>
              <div>📞 {o.phone}{o.email && <> · ✉️ {o.email}</>}</div>
              <div>{o.method === "delivery" ? "Delivery to" : "Pickup at"}: {o.location}</div>
              {o.notes && <div className="muted">Note: {o.notes}</div>}
              <ul>{o.items.map((i, n) => <li key={n}>{i.qty} × {i.name} (size {i.size})</li>)}</ul>
              <div className="row order-total">
                <strong>Total {zar(o.total)} ({usd(o.total)})</strong>
                <button type="button" className="link danger" onClick={() => removeOrder(o)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function Admin() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    store.isLoggedIn().then((v) => {
      setLoggedIn(v);
      setReady(true);
    });
  }, []);

  if (!ready) return <p>Loading…</p>;
  return loggedIn ? <Dashboard onLogout={() => setLoggedIn(false)} /> : <Login onDone={() => setLoggedIn(true)} />;
}
