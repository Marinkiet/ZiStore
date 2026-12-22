import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { CartProvider } from "@/lib/cart";
import CartLink from "@/components/CartLink";
import SiteName from "@/components/SiteName";
import BrandLockup from "@/components/BrandLockup";
import ThemeToggle from "@/components/ThemeToggle";

// Runs before paint so the saved (or system) theme applies with no flash.
const themeScript = `try{var t=localStorage.getItem("theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

const shop = process.env.NEXT_PUBLIC_SHOP_NAME || "ZiStore";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://zistore.vercel.app"),
  title: { default: `${shop} | Move different.`, template: `%s | ${shop}` },
  description: `${shop} — Move different. Fresh sneakers, tees, socks and more.`,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <CartProvider>
          <header className="nav">
            <Link href="/" className="logo"><BrandLockup /></Link>
            <nav className="nav-links" aria-label="Primary">
              <Link href="/">Shop</Link>
              <CartLink />
              <ThemeToggle />
            </nav>
          </header>
          <main className="container">{children}</main>
          <footer className="footer">
            <div className="footer-in">
              <strong className="footer-brand"><img src="/branding/zistore-mark.svg" alt="" className="footer-mark" /><span><SiteName /></span></strong>
              <span>© {new Date().getFullYear()} <SiteName />. Move different.</span>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
