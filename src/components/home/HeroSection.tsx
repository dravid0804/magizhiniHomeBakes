"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { BRAND } from "@/config/brand";
import { BLUR_DATA_URL } from "@/lib/utils";
import { FlourParticles, WheatSprig } from "@/components/ui/Ornaments";

const HEADLINE_WORDS = ["Real", "healthy", "snacks,", "baked", "with", "love."];

export function HeroSection() {
  return (
    <section className="relative flex min-h-screen min-h-[100svh] items-center justify-center overflow-hidden pt-24 sm:pt-28 pb-12 sm:pb-16 px-4 sm:px-6 lg:px-8">
      <FlourParticles />

      {/* Warm radial glow behind hero centerpiece */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] sm:h-[540px] sm:w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/15 blur-[90px] sm:blur-[110px]"
      />

      {/* Layered Floating Product Photos (Desktop >= 1280px, CSS compositor float) */}
      <div className="pointer-events-none hidden xl:block absolute left-8 top-32 z-10 w-52">
        <div className="animate-bakery-float overflow-hidden rounded-3xl border-2 border-gold-bright/50 bg-darker p-1.5 shadow-2xl">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
            <Image
              src="/images/products/ragi-chocolate-jaggery-cake.webp"
              alt="Ragi Chocolate Jaggery Cake"
              fill
              sizes="220px"
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              className="object-cover"
            />
          </div>
          <p className="py-1.5 text-center font-serif text-xs font-semibold text-cream">
            Ragi Jaggery Cake
          </p>
        </div>
      </div>

      <div className="pointer-events-none hidden xl:block absolute right-8 bottom-24 z-10 w-56">
        <div
          style={{ animationDelay: "1.6s" }}
          className="animate-bakery-float overflow-hidden rounded-3xl border-2 border-rose/55 bg-darker p-1.5 shadow-2xl"
        >
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
            <Image
              src="/images/products/sprouted-ragi-laddu.webp"
              alt="Sprouted Ragi & Sesame Laddoo"
              fill
              sizes="220px"
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              className="object-cover"
            />
          </div>
          <p className="py-1.5 text-center font-serif text-xs font-semibold text-cream">
            Sprouted Ragi Laddoo
          </p>
        </div>
      </div>

      {/* Center Content */}
      <div className="relative z-20 mx-auto max-w-4xl text-center">
        {/* Circular logo badge */}
        <div className="mx-auto mb-5 sm:mb-6 w-fit">
          <div className="animate-bakery-float relative h-28 w-28 sm:h-36 sm:w-36 lg:h-40 lg:w-40 overflow-hidden rounded-full border-4 border-gold-bright bg-cream shadow-[0_0_50px_rgba(227,170,82,0.35)]">
            <Image
              src={BRAND.logoPath}
              alt={`${BRAND.name} badge`}
              fill
              sizes="(max-width: 640px) 112px, 160px"
              className="object-cover"
              priority
            />
          </div>
        </div>

        <div className="mb-4 inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-leaf-badge/80 bg-leaf/70 px-3.5 py-1.5 text-xs font-semibold text-cream shadow glass-bar">
          <ShieldCheck className="h-4 w-4 text-gold-bright shrink-0" aria-hidden="true" />
          <span>100% Natural • Zero Preservatives • {BRAND.fssai.badgeText}</span>
        </div>

        {/* Fluid Headline */}
        <h1 className="font-serif text-[clamp(2.1rem,8vw,4.5rem)] font-bold leading-[1.08] tracking-tight text-cream text-balance">
          {HEADLINE_WORDS.map((word, idx) => (
            <span
              key={word + idx}
              className={
                word === "healthy" || word === "love."
                  ? "inline-block mr-[0.24em] font-script font-normal text-gold-bright"
                  : "inline-block mr-[0.24em]"
              }
            >
              {word}
            </span>
          ))}
        </h1>

        <div className="mt-3 sm:mt-4 flex items-center justify-center gap-2">
          <WheatSprig className="hidden sm:block w-12 h-5" />
          <p className="text-base sm:text-xl font-medium text-oat text-pretty">
            &ldquo;{BRAND.tagline}&rdquo;
          </p>
          <WheatSprig flip className="hidden sm:block w-12 h-5" />
        </div>

        <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-oat/95 text-pretty">
          Handcrafted in small home batches using sprouted millets, stone-milled wholewheat, organic jaggery, and pure A2 ghee. Freshly baked only when you order.
        </p>

        {/* Hero Action Buttons */}
        <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-3 sm:gap-4">
          <Link
            href="/order"
            className="order-1 sm:order-2 inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright px-7 py-3.5 text-sm sm:text-base font-bold text-ink shadow-xl hover:brightness-110 active:scale-95 transition"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Order Now</span>
          </Link>
          <Link
            href="/products"
            className="order-2 sm:order-1 inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border-2 border-cream/65 bg-darker/65 px-7 py-3.5 text-sm sm:text-base font-semibold text-cream glass-bar hover:border-gold-bright hover:bg-surface/80 active:scale-95 transition"
          >
            <span>Explore Our Bakes</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Mobile/Tablet Portrait Signature Strip */}
        <div className="mt-8 grid grid-cols-3 gap-2.5 sm:max-w-md sm:mx-auto xl:hidden">
          {[
            { src: "/images/products/ragi-chocolate-jaggery-cake.webp", label: "Millet Cakes" },
            { src: "/images/products/fudgy-ragi-date-brownie.webp", label: "Date Brownies" },
            { src: "/images/products/sprouted-ragi-laddu.webp", label: "Ragi Laddoos" },
          ].map((item) => (
            <Link
              key={item.label}
              href="/products"
              className="overflow-hidden rounded-2xl border border-gold/40 bg-darker/85 p-1 active:scale-95 transition"
            >
              <div className="relative aspect-square overflow-hidden rounded-xl">
                <Image
                  src={item.src}
                  alt={item.label}
                  fill
                  sizes="(max-width: 640px) 110px, 140px"
                  className="object-cover"
                />
              </div>
              <p className="mt-1 text-xs font-medium text-oat truncate">{item.label}</p>
            </Link>
          ))}
        </div>

        {/* Scroll Cue */}
        <a
          href="#trust-strip"
          aria-label="Scroll to explore"
          className="mx-auto mt-7 sm:mt-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold/45 bg-darker/65 text-gold-bright hover:bg-surface transition animate-bounce"
        >
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
