import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { CartProvider } from "@/components/cart";
import CartDrawer from "@/components/CartDrawer";
import SmoothScroll from "@/components/SmoothScroll";

// Self-hosted variable fonts (Latin subset, SIL Open Font License): no request to Google, no render-blocking CSS
const outfit = localFont({ src: "./fonts/Outfit.woff2", weight: "300 600", display: "swap", variable: "--font-display", fallback: ["Helvetica Neue", "Arial", "sans-serif"] });
const assistant = localFont({ src: "./fonts/Assistant.woff2", weight: "300 700", display: "swap", variable: "--font-body", fallback: ["Helvetica Neue", "Arial", "sans-serif"] });

export const metadata: Metadata = {
  title: "Calder & Pine — Track belts, cut to fit",
  description: "Holeless track belts with interchangeable buckles. Forty sizes, one strap.",
};

export const viewport: Viewport = { themeColor: "#04211d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${assistant.variable}`}>
      <head>
        {/* Start fetching the hero marble as early as possible */}
        <link rel="preload" as="image" href="/marble-1920.webp" media="(min-width: 961px)" fetchPriority="high" />
        <link rel="preload" as="image" href="/marble-960.webp" media="(max-width: 960px)" fetchPriority="high" />
      </head>
      <body>
        <CartProvider>
          <SmoothScroll />
          {children}
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
