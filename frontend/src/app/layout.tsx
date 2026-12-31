import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Figtree } from "next/font/google";

import { Providers } from "@/components/site/providers";

import "./globals.css";

const latin = Figtree({ variable: "--font-latin", subsets: ["latin"] });
const devanagari = Anek_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"] });

export const metadata: Metadata = {
  title: { default: "Guruji Sangat Portland | Blessings Always", template: "%s | Guruji Sangat Portland" },
  description:
    "The Portland, Oregon Sangat gathers in loving remembrance of Guruji through satsang, prayer, shabads and seva.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf6f0" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1613" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${latin.variable} ${devanagari.variable} antialiased`}
      // The theme's class is added before React starts, so the page never flashes.
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="bg-primary text-primary-foreground sr-only z-50 rounded-lg px-4 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
