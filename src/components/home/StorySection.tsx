"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";
import { BRAND } from "@/config/brand";
import { BLUR_DATA_URL } from "@/lib/utils";
import { RibbonTitle, WheatSprig } from "@/components/ui/Ornaments";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";

export function StorySection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="stitched-panel overflow-hidden p-6 sm:p-10 lg:p-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Photo */}
          <ScrollReveal className="lg:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border-2 border-gold-bright/50 shadow-2xl">
              <Image
                src="/images/story-workbench.webp"
                alt="Home baker's wooden workbench with stone-ground millet flour, wooden rolling pin, and wholesome cookies"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                placeholder="blur"
                blurDataURL={BLUR_DATA_URL}
                className="object-cover"
              />
              <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-gold/40 bg-darker/90 px-4 py-3 backdrop-blur-md">
                <p className="font-script text-base text-gold-bright">
                  From Our Family Kitchen to Yours
                </p>
                <p className="text-xs text-oat">
                  Small-batch stone-ground millets & unrefined sweeteners
                </p>
              </div>
            </div>
          </ScrollReveal>

          {/* Right Narrative */}
          <ScrollReveal delay={0.12} className="lg:col-span-7 space-y-5">
            <RibbonTitle
              eyebrow="Our Story"
              title="Baked Like Home, Loved By All"
              align="left"
            />
            <p className="text-base leading-relaxed text-cream/95">
              <strong>{BRAND.name}</strong> began with a simple mother&apos;s question: why should delicious cakes, brownies, and evening tea-time snacks mean refined maida, bleached sugar, and unpronounceable preservatives?
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-oat">
              Inside our warm home kitchen, every recipe starts with traditional wisdom—sprouting ragi and foxtail millet, slow-roasting almonds in pure A2 ghee, and sweetening gently with organic country jaggery, palm karupatti, and Medjool dates.
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-oat">
              We never keep weeks-old stock on shelves. Every batch is mixed, rolled, and baked only after you place your request, followed by a warm personal call to confirm every detail.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full bg-cream px-6 py-3 text-sm font-bold text-ink shadow-lg hover:bg-gold-bright transition"
              >
                <span>Read Our Full Story</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <div className="inline-flex items-center gap-2 text-xs text-gold-bright">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{BRAND.fssai.badgeText}</span>
                <WheatSprig className="w-8 h-4" />
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
