"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import Price from "@/components/Price";
import { placeOrder, getStoreName, DEMO } from "@/lib/store";
import { whatsappLink, SELLER_WHATSAPP, orderNumber } from "@/lib/format";

export default function CartPage() {
  const { items, setQty, remove, clear, total } = useCart();
  const [method, setMethod] = useState<"delivery" | "pickup">("delivery");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [waUrl, setWaUrl] = useState("");
  const [orderNo, setOrderNo] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const result = await placeOrder({
        name: String(f.get("name")),
        phone: String(f.get("phone")),
        email: String(f.get("email") || ""),
        method,
        location: String(f.get("location")),
        notes: String(f.get("notes") || ""),
        items: items.map((i) => ({ id: i.product.id, size: i.size, qty: i.qty })),
      });
      if (result.error || !result.id) throw new Error(result.error || "Could not place order");
      const no = orderNumber(result.id);
      setOrderNo(no);
      if (SELLER_WHATSAPP) {
        const url = whatsappLink({
          storeName: await getStoreName(),
          orderNumber: no,
          name: String(f.get("name")),
          phone: String(f.get("phone")),
          method,
          location: String(f.get("location")),
          notes: String(f.get("notes") || ""),
          items: items.map((i) => ({ name: i.product.name, size: i.size, qty: i.qty, price: i.product.price, image: i.product.image_url })),
        });
        setWaUrl(url);
        window.open(url, "_blank");
      }
      clear();
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <div className="panel center">
        <h2>Order placed ✓</h2>
        {orderNo && <p>Your order number: <strong>#{orderNo}</strong></p>}
        <p>{DEMO ? "Demo mode: the order was saved in the admin Orders tab only." : waUrl ? "Your order is saved. Send it to the seller on WhatsApp below so they can contact you." : "Thank you! Your order was received and the seller will contact you shortly."}</p>
        {waUrl && (
          <>
            <p className="muted">Tap below to send your order details to the seller on WhatsApp. It opens with the message ready, you just press send.</p>
            <a href={waUrl} target="_blank" rel="noreferrer" className="btn btn-wa">Send order on WhatsApp</a>
          </>
        )}
        <Link href="/" className="btn">Keep shopping</Link>
      </div>
    );

  if (items.length === 0)
    return (
      <div className="panel center">
        <h2>Your cart is empty</h2>
        <Link href="/" className="btn">Browse products</Link>
      </div>
    );

  return (
    <div className="two-col">
      <div className="panel">
        <h2>Your cart</h2>
        {items.map((i) => (
          <div className="cart-item" key={i.product.id + i.size}>
            <div className="cart-item-main">
              <strong>{i.product.name}</strong>
              <div className="muted">Size: {i.size}</div>
            </div>
            <input
              className="qty-input"
              aria-label={`Quantity for ${i.product.name}`}
              type="number"
              min={0}
              value={i.qty}
              onChange={(e) => setQty(i.product.id, i.size, Number(e.target.value))}
            />
            <div className="cart-item-price"><Price value={i.product.price * i.qty} /></div>
            <button type="button" className="link cart-remove" onClick={() => remove(i.product.id, i.size)}>Remove</button>
          </div>
        ))}
        <div className="row total"><span>Total</span><strong><Price value={total} /></strong></div>
        <p className="muted">Payment is arranged directly with the seller.</p>
      </div>

      <form className="panel checkout-panel" onSubmit={submit}>
        <h2>Place order</h2>
        <label>Full name<input name="name" required maxLength={100} /></label>
        <label>Phone / WhatsApp<input name="phone" required maxLength={40} /></label>
        <label>Email (optional)<input name="email" type="email" maxLength={120} /></label>
        <label>
          Receive by
          <select value={method} onChange={(e) => setMethod(e.target.value as "delivery" | "pickup")}>
            <option value="delivery">Delivery</option>
            <option value="pickup">Pickup</option>
          </select>
        </label>
        <label>
          {method === "delivery" ? "Delivery address" : "Preferred pickup location"}
          <input name="location" required maxLength={250} />
        </label>
        <label>Notes (optional)<textarea name="notes" rows={2} maxLength={500} /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Sending…" : SELLER_WHATSAPP ? "Place order + WhatsApp" : "Send order"}</button>
      </form>
    </div>
  );
}
