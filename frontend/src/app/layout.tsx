import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Mukta, Tiro_Devanagari_Hindi } from "next/font/google";

import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Providers } from "@/components/site/providers";

import "./globals.css";

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600"],
});
const body = Mukta({
  variable: "--font-body",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "700"],
});
const devanagari = Tiro_Devanagari_Hindi({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: "400",
});

export const metadata: Metadata = {
  title: { default: "Guruji Sangat Portland | Blessings Always", template: "%s | Guruji Sangat Portland" },
  description:
    "The Portland, Oregon Sangat gathers in loving remembrance of Guruji through satsang, prayer, shabads and seva.",
};

export const viewport: Viewport = { themeColor: "#493552" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${body.variable} ${devanagari.variable} antialiased`}
    >
      <body className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="bg-deep sr-only z-50 rounded-lg px-4 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <Providers>
          <Header />
          <main id="content" className="flex-1">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
