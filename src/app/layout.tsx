import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  Plus_Jakarta_Sans,
  Noto_Sans_Devanagari,
} from "next/font/google";
import "./globals.css";
import { LocaleProvider } from "@/lib/i18n/context";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { StorefrontProvider } from "@/components/providers/StorefrontProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HastkalaAssistant } from "@/components/ai/HastkalaAssistant";
import { getSiteUrl } from "@/lib/supabase/env";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "HASTKALA — Every craft has a story.",
    template: "%s | HASTKALA",
  },
  description:
    "HASTKALA is an authentic Indian handicrafts marketplace connecting discerning patrons directly with master artisans across pottery, handloom textiles, home decor, jewellery, folk paintings, and woodcraft.",
  keywords: [
    "Indian handicrafts",
    "artisan marketplace",
    "terracotta pottery",
    "handloom textiles",
    "Madhubani paintings",
    "woodcraft India",
    "HASTKALA",
  ],
  openGraph: {
    title: "HASTKALA — Every craft has a story.",
    description:
      "Discover authentic Indian handicrafts directly from verified artisan studios across India.",
    type: "website",
    siteName: "HASTKALA",
    images: ["/images/hero-crafts.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${jakarta.variable} ${devanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream text-espresso">
        <LocaleProvider>
          <ToastProvider>
            <StorefrontProvider>
              <Navbar />
              <main className="flex-1">{children}</main>
              <Footer />
              <HastkalaAssistant />
            </StorefrontProvider>
          </ToastProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
