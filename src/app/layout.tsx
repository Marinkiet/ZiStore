import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { CartProvider } from "@/lib/cart";
import CartLink from "@/components/CartLink";
import SiteName from "@/components/SiteName";
import ThemeToggle from "@/components/ThemeToggle";

// Runs before paint so the saved (or system) theme applies with no flash.
const themeScript = `try{var t=localStorage.getItem("theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

const shop = process.env.NEXT_PUBLIC_SHOP_NAME || "ZiStore";

export const metadata = { title: shop, description: `${shop} - sneakers, t-shirts, socks and more` };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <CartProvider>
          <header className="nav">
            <Link href="/" className="logo"><SiteName /></Link>
            <nav>
              <Link href="/">Shop</Link>
              <CartLink />
              <ThemeToggle />
            </nav>
          </header>
          <main className="container">{children}</main>
          <footer className="footer">
            <div className="footer-in">
              <strong><SiteName /></strong>
              <span>© {new Date().getFullYear()} <SiteName />. All rights reserved.</span>
              <Link href="/admin">Seller login</Link>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
