import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans, Lobster_Two } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/config/brand";
import { AppShell } from "@/components/layout/AppShell";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const lobster = Lobster_Two({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-lobster",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://magizhinihomebakes.vercel.app";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#3A2110",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND.name} | ${BRAND.tagline}`,
    template: `%s | ${BRAND.name}`,
  },
  description:
    "Naturally made, preservative-free artisanal millet cakes, ragi brownies, almond cookies, and wholesome traditional snacks baked fresh to order.",
  keywords: [
    "Magizhini Home Bakes",
    "healthy home bakery",
    "millet cakes",
    "ragi brownies",
    "jaggery cookies",
    "no preservatives snacks",
    "homemade healthy snacks",
  ],
  openGraph: {
    type: "website",
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      "Real healthy snacks baked fresh with sprouted millets, whole grains, and unrefined jaggery. Zero preservatives.",
    images: [{ url: BRAND.logoPath, width: 1200, height: 1200, alt: BRAND.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      "Real healthy snacks baked fresh with sprouted millets, whole grains, and unrefined jaggery. Zero preservatives.",
    images: [BRAND.logoPath],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Bakery",
    name: BRAND.name,
    slogan: BRAND.tagline,
    image: `${siteUrl}${BRAND.logoPath}`,
    telephone: `+91${BRAND.primaryPhone.raw}`,
    sameAs: [BRAND.instagram.url],
    address: {
      "@type": "PostalAddress",
      streetAddress: BRAND.location.addressLine1,
      addressLocality: BRAND.location.city,
      addressRegion: BRAND.location.state,
      postalCode: BRAND.location.pinCode,
      addressCountry: "IN",
    },
    priceRange: "₹₹",
  };

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${lobster.variable} ${dmSans.variable} h-full antialiased`}
    >
      <body className="bakery-grain min-h-full flex flex-col bg-cocoa text-cream selection:bg-gold-bright selection:text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
