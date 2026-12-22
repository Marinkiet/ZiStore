import type { Metadata } from "next";
import HomeClient from "./home-client";

const shop = process.env.NEXT_PUBLIC_SHOP_NAME || "ZiStore";
const slogan = "Move different.";
const description = `${shop} — fresh sneakers, t-shirts and socks. Shop local styles with delivery or pickup available.`;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://zistore.vercel.app";

export const metadata: Metadata = {
  title: `${shop} | ${slogan}`,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title: `${shop} | ${slogan}`,
    description,
    url: "/",
    siteName: shop,
    type: "website",
    locale: "en_ZA",
    images: [{ url: "/branding/zistore-og.svg", width: 1200, height: 630, alt: `${shop} — ${slogan}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${shop} | ${slogan}`,
    description,
    images: ["/branding/zistore-og.svg"],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  name: shop,
  slogan,
  description,
  url: siteUrl,
  logo: `${siteUrl}/branding/zistore-mark.svg`,
  currenciesAccepted: "ZAR",
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <HomeClient />
    </>
  );
}
