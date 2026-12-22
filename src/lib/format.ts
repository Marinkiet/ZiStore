// Prices are stored in ZAR. USD is derived using this rate (ZAR per 1 USD). Update it in .env.local.
export const ZAR_PER_USD = Number(process.env.NEXT_PUBLIC_ZAR_PER_USD) || 18.5;

const num = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const zar = (n: number) => `R${num(Number(n))}`;
export const usd = (n: number) => `$${num(Number(n) / ZAR_PER_USD)}`;
export const bothPrices = (n: number) => `${zar(n)} (${usd(n)})`;

// ---- Sizes ----
// Sneaker sizes are stored as UK sizes: adults "3".."13" (halves allowed), kids "8K".."13K" and youth "1Y".."2.5Y".
// US and EU are calculated (approximate; brands differ by about half a size).
const range = (from: number, to: number) => {
  const out: number[] = [];
  for (let n = from; n <= to; n += 0.5) out.push(n);
  return out;
};
export const ADULT_SIZES = range(3, 13).map(String); // starts at UK 3
export const KIDS_SIZES = [...range(8, 13).map((n) => `${n}K`), ...range(1, 2.5).map((n) => `${n}Y`)];
export const CLOTHING_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
export const OTHER_SIZES = ["One size", "S", "M", "L", "XL"];

export function sizeLabel(category: string, size: string): string {
  const s = size.trim();
  if (category !== "sneakers" || !s) return size;
  const kid = /^(\d+(?:\.5)?)([KY])$/i.exec(s);
  if (kid) {
    const uk = Number(kid[1]);
    const t = kid[2].toUpperCase();
    return `UK ${uk}${t} / US ${uk + 0.5}${t} / EU ${t === "K" ? uk + 18 : uk + 32}`;
  }
  const uk = Number(s);
  if (!Number.isNaN(uk)) return `UK ${uk} / US ${uk + 1} / EU ${uk + 34}`;
  return size;
}

// Short unique order number derived from the order id, e.g. ZS-3F9A12BC.
export const orderNumber = (id: string) => `ZS-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;

const absUrl = (u?: string | null) => {
  if (!u || u.startsWith("data:")) return "";
  return u.startsWith("/") && typeof window !== "undefined" ? window.location.origin + u : u;
};

// ---- WhatsApp ----
export const SELLER_WHATSAPP = (process.env.NEXT_PUBLIC_SELLER_WHATSAPP || "").replace(/\D/g, "");

type WaOrder = {
  storeName: string;
  orderNumber?: string;
  name?: string;
  phone?: string;
  method?: "delivery" | "pickup";
  location?: string;
  notes?: string;
  items: { name: string; size: string; qty: number; price: number; image?: string | null }[];
};

/** Builds a wa.me link that opens WhatsApp with the order text filled in for the seller. */
export function whatsappLink(o: WaOrder): string {
  const total = o.items.reduce((s, i) => s + i.price * i.qty, 0);
  const lines = [
    `*New order ${o.orderNumber ? "#" + o.orderNumber : ""} - ${o.storeName}*`,
    "",
    ...o.items.flatMap((i) => [
      `• ${i.qty} x ${i.name}${i.size && i.size !== "One size" ? ` (${i.size})` : ""} - ${zar(i.price * i.qty)}`,
      ...(absUrl(i.image) ? [`  ${absUrl(i.image)}`] : []),
    ]),
    "",
    `*Total:* ${zar(total)} (${usd(total)})`,
    "",
    ...(o.name ? [`*Name:* ${o.name}`] : ["*Name:* "]),
    ...(o.phone ? [`*Phone:* ${o.phone}`] : []),
    ...(o.location
      ? [`*${o.method === "pickup" ? "Pickup location" : "Delivery address"}:* ${o.location}`]
      : ["*Delivery or pickup, and where:* "]),
    ...(o.notes ? [`*Notes:* ${o.notes}`] : []),
  ];
  return `https://wa.me/${SELLER_WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`;
}
