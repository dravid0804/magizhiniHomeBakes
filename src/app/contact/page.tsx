import React from "react";
import type { Metadata } from "next";
import { Clock, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { BRAND, buildWhatsAppUrl } from "@/config/brand";
import { InstagramIcon, RibbonTitle } from "@/components/ui/Ornaments";
import { ContactClient, InteractiveMapEmbed } from "@/components/contact/ContactClient";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Call, WhatsApp, or write to ${BRAND.name} for custom healthy bakes, festive hampers, and order inquiries.`,
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:pt-28 pb-20 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
      <RibbonTitle
        as="h1"
        eyebrow="Get In Touch"
        title="Talk With Our Home Kitchen"
        subtitle="We love chatting about custom millet cakes, allergy-friendly treats, and festive snack boxes."
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactClient />
        </div>

        <aside className="lg:col-span-5 space-y-6">
          <div className="stitched-panel p-5 sm:p-7 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-gold-bright">
              Direct Contact Details
            </h2>

            <div className="space-y-3 text-sm text-cream">
              {BRAND.phones.map((p, idx) => (
                <div
                  key={p.raw}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-darker/70 p-3"
                >
                  <a
                    href={p.telHref}
                    className="inline-flex min-h-[44px] items-center gap-2 font-semibold hover:text-gold-bright transition"
                  >
                    <Phone className="h-4 w-4 text-gold-bright shrink-0" aria-hidden="true" />
                    <span>{p.display}</span>
                  </a>
                  <a
                    href={buildWhatsAppUrl(BRAND.defaultWhatsappMessage, idx as 0 | 1)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-leaf-badge px-4 py-2 text-xs font-bold text-cream hover:brightness-110 transition"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              ))}

              <a
                href={BRAND.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[52px] items-center gap-3 rounded-2xl border border-gold/25 bg-darker/70 p-3.5 hover:border-rose transition"
              >
                <InstagramIcon className="h-5 w-5 text-rose shrink-0" />
                <div>
                  <p className="font-semibold">@{BRAND.instagram.handle}</p>
                  <p className="text-xs text-oat">Follow us on Instagram</p>
                </div>
              </a>

              <div className="space-y-2.5 pt-2 text-oat">
                <p className="flex items-start gap-2.5 wrap-anywhere">
                  <MapPin className="h-4 w-4 text-gold-bright mt-1 shrink-0" aria-hidden="true" />
                  <span>{BRAND.location.fullAddress}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-gold-bright mt-1 shrink-0" aria-hidden="true" />
                  <span>{BRAND.location.openingHours}</span>
                </p>
                <p className="flex items-center gap-2 text-xs font-semibold text-cream pt-1">
                  <ShieldCheck className="h-4 w-4 text-gold-bright shrink-0" aria-hidden="true" />
                  <span>{BRAND.fssai.badgeText}</span>
                </p>
              </div>
            </div>
          </div>

          <InteractiveMapEmbed
            title={`${BRAND.name} service area map`}
            src={`https://maps.google.com/maps?q=${BRAND.location.mapEmbedQuery}&t=&z=12&ie=UTF8&iwloc=&output=embed`}
          />
        </aside>
      </div>
    </div>
  );
}
