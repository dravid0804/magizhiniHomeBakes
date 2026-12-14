"use client";

import React from "react";
import { Award, ChefHat, HeartHandshake, ShieldCheck, Smile, Sparkles } from "lucide-react";
import type { SiteStats } from "@/types";
import { BRAND } from "@/config/brand";
import { CountUp, ScrollReveal } from "@/components/ui/MotionPrimitives";
import { RibbonTitle } from "@/components/ui/Ornaments";

export function AchievementsSection({ stats }: { stats: SiteStats }) {
  const counters = [
    {
      label: "Happy Customers",
      value: stats.happy_customers,
      icon: Smile,
      suffix: "+",
    },
    {
      label: "Orders Delivered",
      value: stats.orders_delivered,
      icon: HeartHandshake,
      suffix: "+",
    },
    {
      label: "Flavours Created",
      value: stats.flavours_created,
      icon: Sparkles,
      suffix: "+",
    },
    {
      label: "Years of Baking",
      value: stats.years_baking,
      icon: ChefHat,
      suffix: "+",
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
      <ScrollReveal>
        <RibbonTitle
          eyebrow="Milestones & Trust"
          title="Crafted With Pride & Consistency"
          subtitle="Every number reflects families who chose clean, wholesome snacks for their celebrations and daily tiffin."
        />
      </ScrollReveal>

      <div className="mt-10 sm:mt-12 grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
        {counters.map((item, idx) => {
          const Icon = item.icon;
          return (
            <ScrollReveal key={item.label} delay={idx * 0.06}>
              <div className="glass-surface flex h-full flex-col items-center justify-center rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-center hover:border-gold-bright/65 transition">
                <div className="mb-2.5 sm:mb-3 inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-gold-bright/45 bg-darker text-gold-bright">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="font-serif text-3xl sm:text-5xl font-bold text-cream tabular-nums">
                  <CountUp target={item.value} suffix={item.suffix} />
                </p>
                <p className="mt-1.5 text-xs sm:text-sm font-medium uppercase tracking-wider text-oat">
                  {item.label}
                </p>
              </div>
            </ScrollReveal>
          );
        })}
      </div>

      {/* Awards & FSSAI Row */}
      <ScrollReveal delay={0.1}>
        <div className="mt-6 sm:mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-gold/30 bg-darker/80 px-5 py-4 text-center md:flex-row md:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
            <Award className="h-6 w-6 shrink-0 text-gold-bright" aria-hidden="true" />
            <p className="text-sm text-oat">
              {stats.awards_note ||
                "FSSAI Licensed Home Kitchen • Zero Preservative Pledge • 100% Small-Batch Handcrafted"}
            </p>
          </div>
          <div className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-leaf-badge/80 bg-leaf/70 px-4 py-2 text-xs font-bold text-cream">
            <ShieldCheck className="h-4 w-4 text-gold-bright shrink-0" aria-hidden="true" />
            <span>{BRAND.fssai.badgeText}</span>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
