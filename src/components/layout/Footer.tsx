import React from "react";
import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, ShieldCheck, Clock } from "lucide-react";
import { BRAND, buildWhatsAppUrl } from "@/config/brand";
import { HeartDivider, InstagramIcon } from "@/components/ui/Ornaments";

export function Footer() {
  return (
    <footer
      style={{ paddingBottom: "calc(5.5rem + env(safe-area-inset-bottom))" }}
      className="relative z-10 mt-16 lg:mt-20 border-t border-gold/30 bg-darker text-cream lg:pb-14"
    >
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-gold-bright bg-cream shadow-lg shrink-0">
                <Image
                  src={BRAND.logoPath}
                  alt={BRAND.name}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
              <div>
                <p className="font-script text-xl text-cream">{BRAND.name}</p>
                <p className="text-xs text-gold-bright">{BRAND.tagline}</p>
              </div>
            </div>
            <p className="text-sm text-oat leading-relaxed">
              Small-batch, handcrafted healthy snacks and artisanal bakes made with sprouted millets, whole grains, and unrefined jaggery.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-leaf-badge/70 bg-leaf/60 px-3.5 py-2 text-xs font-semibold text-cream">
              <ShieldCheck className="h-4 w-4 text-gold-bright shrink-0" aria-hidden="true" />
              <span>{BRAND.fssai.badgeText}</span>
            </div>
          </div>

          {/* Quick Links: 2-column grid on mobile, single column on desktop */}
          <div>
            <h3 className="font-serif text-xl font-bold text-gold-bright mb-3">
              Explore
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1 lg:grid-cols-1 text-sm text-oat">
              {[
                { href: "/", label: "Home" },
                { href: "/about", label: "Our Story" },
                { href: "/products", label: "All Bakes" },
                { href: "/reviews", label: "Reviews" },
                { href: "/order", label: "Order Request" },
                { href: "/contact", label: "Contact" },
                { href: "/admin", label: "Owner Admin" },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center px-1 hover:text-cream transition"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Numbers */}
          <div>
            <h3 className="font-serif text-xl font-bold text-gold-bright mb-3">
              Call or WhatsApp
            </h3>
            <ul className="space-y-2 text-sm text-oat">
              {BRAND.phones.map((p, idx) => (
                <li key={p.raw} className="rounded-xl border border-gold/15 bg-cocoa/35 p-2.5 space-y-1">
                  <a
                    href={p.telHref}
                    className="inline-flex min-h-[44px] items-center gap-2 font-medium text-cream hover:text-gold-bright transition"
                  >
                    <Phone className="h-4 w-4 text-gold-bright shrink-0" aria-hidden="true" />
                    <span>{p.display}</span>
                  </a>
                  <div>
                    <a
                      href={buildWhatsAppUrl(BRAND.defaultWhatsappMessage, idx as 0 | 1)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center text-xs font-semibold text-rose hover:underline"
                    >
                      Message on WhatsApp →
                    </a>
                  </div>
                </li>
              ))}
              <li className="pt-1">
                <a
                  href={BRAND.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gold/30 bg-surface/60 px-4 py-2 text-xs font-medium text-cream hover:border-gold-bright transition"
                >
                  <InstagramIcon className="h-4 w-4 text-rose" />
                  <span>@{BRAND.instagram.handle}</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Kitchen Hours & Address */}
          <div>
            <h3 className="font-serif text-xl font-bold text-gold-bright mb-3">
              Home Kitchen
            </h3>
            <div className="space-y-3 text-sm text-oat">
              <p className="flex items-start gap-2 wrap-anywhere">
                <MapPin className="h-4 w-4 text-gold-bright mt-1 shrink-0" aria-hidden="true" />
                <span>{BRAND.location.fullAddress}</span>
              </p>
              <p className="flex items-start gap-2">
                <Clock className="h-4 w-4 text-gold-bright mt-1 shrink-0" aria-hidden="true" />
                <span>{BRAND.location.openingHours}</span>
              </p>
            </div>
          </div>
        </div>

        <HeartDivider className="my-7" />

        <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-oat sm:flex-row">
          <p>
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
          <p className="font-serif text-sm italic text-gold-bright">
            {BRAND.footerPromise}
          </p>
        </div>
      </div>
    </footer>
  );
}
