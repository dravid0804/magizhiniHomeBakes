"use client";

import React from "react";
import { Heart, Leaf, ShieldCheck, Wheat } from "lucide-react";
import { RibbonTitle } from "@/components/ui/Ornaments";
import { ScrollReveal, TiltCard } from "@/components/ui/MotionPrimitives";

const PROMISES = [
  {
    icon: Leaf,
    title: "Naturally Made",
    desc: "Crafted solely with stone-ground millets, unrefined country jaggery, Medjool dates, and pure cold-pressed oils.",
    accent: "text-leaf-badge bg-leaf/35 border-leaf-badge/60",
  },
  {
    icon: ShieldCheck,
    title: "Zero Preservatives",
    desc: "No chemical softeners, synthetic emulsifiers, refined maida, or artificial flavours—ever. Pure honest food.",
    accent: "text-gold-bright bg-gold/20 border-gold-bright/50",
  },
  {
    icon: Wheat,
    title: "Wholesome Ingredients",
    desc: "Every grain is soaked, sprouted, roasted, and milled fresh so kids and elders alike enjoy deep nutrition.",
    accent: "text-gold-bright bg-gold/20 border-gold-bright/50",
  },
  {
    icon: Heart,
    title: "Baked With Love",
    desc: "Prepared in small home batches only after you request your order, ensuring warm oven-fresh arrival.",
    accent: "text-rose bg-rose/20 border-rose/50",
  },
];

export function PromiseSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <ScrollReveal>
        <RibbonTitle
          eyebrow="Our Kitchen Promise"
          title="Pure Ingredients, Zero Shortcuts"
          subtitle="What goes into our mixing bowl is what you would proudly serve your own family."
        />
      </ScrollReveal>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {PROMISES.map((item, idx) => {
          const Icon = item.icon;
          return (
            <ScrollReveal key={item.title} delay={idx * 0.08}>
              <TiltCard className="h-full">
                <div className="stitched-panel flex h-full flex-col items-start p-6 sm:p-7">
                  <div
                    className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${item.accent}`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-cream">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-oat">
                    {item.desc}
                  </p>
                </div>
              </TiltCard>
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
}
