import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { CartProvider } from "@/components/cart";
import CartDrawer from "@/components/CartDrawer";
import SmoothScroll from "@/components/SmoothScroll";
import { SettingsProvider } from "@/components/settings";
import { getSettings } from "@/lib/settings";

// Self-hosted variable fonts (Latin subset, SIL Open Font License): no request to Google, no render-blocking CSS
const outfit = localFont({ src: "./fonts/Outfit.woff2", weight: "300 600", display: "swap", variable: "--font-display", fallback: ["Helvetica Neue", "Arial", "sans-serif"] });
const cinzel = localFont({ src: "./fonts/Cinzel.woff2", weight: "400 900", display: "swap", variable: "--font-head", fallback: ["Georgia", "serif"] });
const assistant = localFont({ src: "./fonts/Assistant.woff2", weight: "300 700", display: "swap", variable: "--font-body", fallback: ["Helvetica Neue", "Arial", "sans-serif"] });

export const metadata: Metadata = {
  title: "Emerald Belts — Track belts, cut to fit",
  description: "Belts that last, with no holes. A hidden track gives you an exact fit, and the buckles are interchangeable.",
};

export const viewport: Viewport = { themeColor: "#06281e" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <html lang="en" className={`${cinzel.variable} ${outfit.variable} ${assistant.variable}`}>
      <head>
        {/* Start fetching the marble as early as possible */}
        <link rel="preload" as="image" href="/emerald-marble-wide.webp" media="(min-width: 961px)" fetchPriority="high" />
        <link rel="preload" as="image" href="/emerald-marble-tall.webp" media="(max-width: 960px)" fetchPriority="high" />
      </head>
      <body>
        <SettingsProvider value={settings}>
          <CartProvider>
            <SmoothScroll />
            {children}
            <CartDrawer />
          </CartProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
