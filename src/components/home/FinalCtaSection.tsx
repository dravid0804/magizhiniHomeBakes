import React from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { BRAND, buildWhatsAppUrl } from "@/config/brand";
import { FlourParticles, WheatSprig } from "@/components/ui/Ornaments";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";

export function FinalCtaSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <ScrollReveal>
        <div className="stitched-panel relative overflow-hidden bg-gradient-to-br from-surface via-darker to-cocoa px-5 py-10 sm:px-12 sm:py-14 text-center">
          <FlourParticles />
          <div className="relative z-10 mx-auto max-w-2xl">
            <div className="mb-3 flex items-center justify-center gap-2 text-gold-bright">
              <WheatSprig className="w-8 h-3.5 sm:w-10 sm:h-4" />
              <span className="text-xs font-semibold uppercase tracking-[0.18em]">
                Freshly Baked To Order
              </span>
              <WheatSprig flip className="w-8 h-3.5 sm:w-10 sm:h-4" />
            </div>
            <h2 className="font-serif text-[clamp(1.75rem,5vw,3rem)] font-bold text-cream text-balance">
              Craving something wholesome?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-oat">
              Send an order request in under a minute—no online payment needed. We bake fresh and call you personally to confirm.
            </p>
            <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-3 sm:gap-4">
              <Link
                href="/order"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright px-7 py-3.5 text-sm sm:text-base font-bold text-ink shadow-xl hover:brightness-110 transition"
              >
                <span>Place Order Request</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={buildWhatsAppUrl(
                  `Hi ${BRAND.name}, I'm craving something wholesome! Could you share today's fresh bake options?`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-leaf-badge bg-leaf-badge px-7 py-3.5 text-sm sm:text-base font-semibold text-cream shadow-lg hover:brightness-110 transition"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
