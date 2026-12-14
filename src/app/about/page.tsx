import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Heart,
  Leaf,
  ShieldCheck,
  Sprout,
  Wheat,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { getSiteStats } from "@/lib/db";
import { BLUR_DATA_URL } from "@/lib/utils";
import { HeartDivider, RibbonTitle } from "@/components/ui/Ornaments";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Story & Natural Promise",
  description: `Discover how ${BRAND.name} crafts real healthy snacks with sprouted millets, unrefined jaggery, and zero preservatives.`,
};

const PROCESS_STEPS = [
  {
    icon: Sprout,
    title: "1. Soak & Sprout",
    text: "Whole finger millet (ragi), foxtail millet, and kodo millet are washed, soaked, sprouted, and sun-dried for maximum digestibility and nutrition.",
  },
  {
    icon: Wheat,
    title: "2. Stone-Mill & Roast",
    text: "Grains are milled in small batches and slow-roasted in heavy cast-iron kadais with A2 cow ghee or cold-pressed oils for deep, nutty aroma.",
  },
  {
    icon: Leaf,
    title: "3. Natural Sweetening Only",
    text: "Zero refined white sugar. We sweeten strictly with Udangudi palm karupatti, organic Nattu Sakkarai, Medjool dates, and ripe hill fruits.",
  },
  {
    icon: Heart,
    title: "4. Baked Fresh To Request",
    text: "Nothing sits on a shelf for weeks. We bake only after your order request is confirmed by phone or WhatsApp.",
  },
];

export default async function AboutPage() {
  const stats = await getSiteStats();

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-20 sm:px-6 lg:px-8 space-y-16">
      <RibbonTitle
        as="h1"
        eyebrow="Who We Are"
        title="Our Story & Natural Promise"
        subtitle={`"${BRAND.tagline}" — every recipe starts in a warm family kitchen with honest ingredients.`}
      />

      {/* Split Story Block */}
      <section className="stitched-panel p-6 sm:p-10 lg:p-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border-2 border-gold-bright/50 shadow-2xl">
              <Image
                src="/images/story-workbench.webp"
                alt="Magizhini Home Bakes kitchen workbench"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                placeholder="blur"
                blurDataURL={BLUR_DATA_URL}
                className="object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <p className="font-script text-2xl text-gold-bright">
              Wholesome joy in every bite
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-cream">
              Why We Started {BRAND.name}
            </h2>
            <p className="text-base text-cream/95 leading-relaxed">
              Modern snack aisles are filled with refined flour, palmolein, artificial essence, and hidden preservatives—even inside treats marketed as &ldquo;healthy&rdquo;. We founded {BRAND.name} to give families a bakery they can trust completely.
            </p>
            <p className="text-sm sm:text-base text-oat leading-relaxed">
              Every cake, brownie, laddoo, and biscuit is prepared at home using time-tested South Indian grains—ragi, thinai, varagu, kambu, and heirloom khapli wheat—sourced directly from mindful farms and paired with pure spices, nuts, and unrefined jaggery.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2 sm:grid-cols-4">
              <div className="rounded-2xl border border-gold/30 bg-darker/75 p-4 text-center">
                <p className="font-serif text-2xl font-bold text-gold-bright">
                  {stats.happy_customers}+
                </p>
                <p className="text-xs text-oat">Happy Families</p>
              </div>
              <div className="rounded-2xl border border-gold/30 bg-darker/75 p-4 text-center">
                <p className="font-serif text-2xl font-bold text-gold-bright">
                  {stats.orders_delivered}+
                </p>
                <p className="text-xs text-oat">Orders Delivered</p>
              </div>
              <div className="rounded-2xl border border-gold/30 bg-darker/75 p-4 text-center">
                <p className="font-serif text-2xl font-bold text-gold-bright">
                  {stats.flavours_created}+
                </p>
                <p className="text-xs text-oat">Wholesome Recipes</p>
              </div>
              <div className="rounded-2xl border border-gold/30 bg-darker/75 p-4 text-center">
                <p className="font-serif text-2xl font-bold text-gold-bright">
                  {stats.years_baking}+
                </p>
                <p className="text-xs text-oat">Years Baking</p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-leaf-badge/80 bg-leaf/65 px-4 py-2 text-xs font-bold text-cream">
              <ShieldCheck className="h-4 w-4 text-gold-bright" aria-hidden="true" />
              <span>{BRAND.fssai.badgeText}</span>
            </div>
          </div>
        </div>
      </section>

      <HeartDivider />

      {/* 4-Step Craft Process */}
      <section>
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-cream text-center mb-10">
          From Whole Grain to Warm Treat
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="stitched-panel p-6 space-y-3">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gold-bright/45 bg-darker text-gold-bright">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-serif text-2xl font-bold text-cream">
                  {step.title}
                </h3>
                <p className="text-sm text-oat leading-relaxed">{step.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Zero Compromise Guarantee */}
      <section className="glass-surface rounded-3xl p-8 text-center space-y-4">
        <Award className="mx-auto h-10 w-10 text-gold-bright" aria-hidden="true" />
        <h2 className="font-serif text-3xl font-bold text-cream">
          Our Zero-Compromise Ingredient Pledge
        </h2>
        <p className="mx-auto max-w-2xl text-sm sm:text-base text-oat">
          No Maida • No Refined Sugar • No Hydrogenated Fats • No Preservatives • No Synthetic Colours. Just pure, nourishing home bakes certified under {BRAND.fssai.badgeText}.
        </p>
        <div className="pt-2">
          <Link
            href="/products"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright px-7 py-3 text-sm font-bold text-ink shadow-lg hover:brightness-110 transition"
          >
            <span>Explore Our Menu</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
