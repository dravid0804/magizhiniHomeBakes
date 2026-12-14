"use client";

import React from "react";
import { ClipboardList, PhoneCall, ShoppingBag, SlidersHorizontal } from "lucide-react";
import { RibbonTitle } from "@/components/ui/Ornaments";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";

const STEPS = [
  {
    num: "01",
    title: "Choose Your Bakes",
    desc: "Browse our millet cakes, date brownies, cookies, and traditional snacks crafted without preservatives.",
    icon: ShoppingBag,
  },
  {
    num: "02",
    title: "Select Quantity & Notes",
    desc: "Pick pack sizes, customisation preferences, and add items straight to your basket.",
    icon: SlidersHorizontal,
  },
  {
    num: "03",
    title: "Send Order Request",
    desc: "Share your delivery slot and contact details—no online payment or card needed.",
    icon: ClipboardList,
  },
  {
    num: "04",
    title: "We Call To Confirm",
    desc: "The baker personally calls or WhatsApps you to confirm fresh baking time, delivery, and final price.",
    icon: PhoneCall,
  },
];

export function HowItWorksSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
      <ScrollReveal>
        <RibbonTitle
          eyebrow="Simple & Personal"
          title="How Ordering Works"
          subtitle="Warm human service from mixing bowl to doorstep—four effortless steps."
        />
      </ScrollReveal>

      {/* Mobile: vertical timeline with left line; Tablet: 2x2 grid; Desktop: 4-across horizontal timeline */}
      <div className="relative mt-10 sm:mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {/* Mobile vertical line */}
        <div
          aria-hidden="true"
          className="md:hidden absolute left-7 top-7 bottom-7 w-0.5 border-l-2 border-dashed border-gold-bright/45"
        />

        {/* Desktop horizontal line */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute left-14 right-14 top-12 h-0.5 border-t-2 border-dashed border-gold-bright/40"
        />

        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <ScrollReveal key={step.num} delay={idx * 0.08}>
              <div className="stitched-panel relative flex h-full flex-row md:flex-col items-start md:items-center gap-4 md:gap-0 p-5 sm:p-6 text-left md:text-center">
                <div className="relative z-10 md:mb-4 flex h-12 w-12 md:h-14 md:w-14 shrink-0 items-center justify-center rounded-full border-2 border-gold-bright bg-darker text-gold-bright shadow-lg">
                  <Icon className="h-5 w-5 md:h-6 md:w-6" aria-hidden="true" />
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-rose text-[11px] font-bold text-ink">
                    {step.num}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-cream">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 md:mt-2 text-sm text-oat leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
}
