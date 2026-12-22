import { zar, usd } from "@/lib/format";

export default function Price({ value }: { value: number }) {
  return (
    <span className="price-wrap">
      <span className="price">{zar(value)}</span>
      <span className="price-usd">≈ {usd(value)}</span>
    </span>
  );
}
