"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Product } from "@/types";
import { RibbonTitle } from "@/components/ui/Ornaments";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";
import { ProductCard } from "@/components/products/ProductCard";

export function FeaturedCarousel({ products }: { products: Product[] }) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
      <ScrollReveal>
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row md:items-end">
          <RibbonTitle
            eyebrow="Fresh From The Oven"
            title="Signature Wholesome Bakes"
            subtitle="Swipe or browse our most-loved millet cakes, brownies, cookies, and healthy snacks."
            align="left"
          />

          <div className="hidden md:flex items-center gap-3 self-center md:self-auto">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label="Previous featured products"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold/45 bg-surface/80 text-cream hover:border-gold-bright hover:bg-surface-hover transition"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label="Next featured products"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold/45 bg-surface/80 text-cream hover:border-gold-bright hover:bg-surface-hover transition"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <Link
              href="/products"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-cream px-5 py-2.5 text-sm font-bold text-ink shadow-md hover:bg-gold-bright transition whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </ScrollReveal>

      {/* Native horizontal snap-scrolling carousel with touch-pan-y so vertical page scrolling is never blocked */}
      <div
        ref={scrollerRef}
        role="region"
        aria-label="Featured wholesome bakes"
        tabIndex={0}
        className="mt-8 sm:mt-10 flex gap-3.5 sm:gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth touch-pan-y"
      >
        {products.map((product, idx) => (
          <div
            key={product.id}
            className="w-[78vw] sm:w-[44vw] md:w-[42vw] lg:w-[30%] shrink-0 snap-start"
          >
            <ProductCard product={product} index={idx} />
          </div>
        ))}
      </div>

      {/* Full-width View All CTA on mobile */}
      <div className="mt-4 md:hidden">
        <Link
          href="/products"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-cream px-6 py-3 text-sm font-bold text-ink shadow-md hover:bg-gold-bright transition"
        >
          <span>View All Wholesome Bakes</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
