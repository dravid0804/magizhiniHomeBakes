import React from "react";
import { Sparkles } from "lucide-react";

const BADGES = [
  "100% Natural",
  "No Preservatives",
  "No Artificial Colours",
  "Freshly Baked to Order",
  "Small Batches",
  "Real Ingredients",
  "FSSAI Licensed",
];

export function TrustMarquee() {
  return (
    <section
      id="trust-strip"
      aria-label="Our purity commitments"
      className="relative z-10 overflow-hidden border-y border-gold/30 bg-darker/90 py-3.5"
    >
      <div className="animate-marquee flex items-center gap-8">
        {[...BADGES, ...BADGES, ...BADGES].map((label, idx) => (
          <div
            key={`${label}-${idx}`}
            className="flex items-center gap-3 whitespace-nowrap text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-cream"
          >
            <Sparkles className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
