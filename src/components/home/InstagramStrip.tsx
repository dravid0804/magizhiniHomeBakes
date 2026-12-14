import React from "react";
import Image from "next/image";
import { BRAND } from "@/config/brand";
import { BLUR_DATA_URL } from "@/lib/utils";
import { InstagramIcon, RibbonTitle } from "@/components/ui/Ornaments";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";

const TILES = [
  {
    src: "/images/products/ragi-chocolate-jaggery-cake.webp",
    caption: "Warm Ragi Chocolate Jaggery Cake",
  },
  {
    src: "/images/products/foxtail-millet-almond-cookies.webp",
    caption: "Golden Thinai Almond Cookies",
  },
  {
    src: "/images/products/fudgy-ragi-date-brownie.webp",
    caption: "Medjool Date Ragi Brownies",
  },
  {
    src: "/images/products/sprouted-ragi-laddu.webp",
    caption: "Hand-Rolled Sprouted Ragi Laddoos",
  },
  {
    src: "/images/products/karupatti-elaneer-pudding.webp",
    caption: "Karupatti Elaneer Pudding",
  },
  {
    src: "/images/story-workbench.webp",
    caption: "Inside Our Home Kitchen",
  },
];

export function InstagramStrip() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
      <ScrollReveal>
        <RibbonTitle
          eyebrow="Fresh Batch Diaries"
          title={`@${BRAND.instagram.handle}`}
          subtitle="Follow our daily baking reels, festive hampers, and wholesome kitchen stories on Instagram."
        />
      </ScrollReveal>

      <div className="mt-8 sm:mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6 sm:gap-4">
        {TILES.map((tile, idx) => (
          <a
            key={tile.src + idx}
            href={BRAND.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative aspect-square overflow-hidden rounded-2xl border border-gold/35 bg-darker shadow-lg"
          >
            <Image
              src={tile.src}
              alt={tile.caption}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              className="object-cover transition-transform duration-500 md:group-hover:scale-110"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-darker/90 via-darker/40 to-transparent p-2.5 sm:inset-0 sm:flex sm:flex-col sm:items-center sm:justify-center sm:bg-darker/75 sm:p-3 sm:text-center sm:opacity-0 sm:transition-opacity sm:duration-300 sm:group-hover:opacity-100">
              <InstagramIcon className="hidden sm:block h-6 w-6 text-rose mb-1.5" />
              <span className="text-xs font-medium text-cream line-clamp-2">
                {tile.caption}
              </span>
            </div>
          </a>
        ))}
      </div>

      <div className="mt-7 text-center">
        <a
          href={BRAND.instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-rose/60 bg-surface/80 px-6 py-2.5 text-sm font-semibold text-cream hover:bg-rose hover:text-ink transition"
        >
          <InstagramIcon className="h-4 w-4" />
          <span>Follow @{BRAND.instagram.handle}</span>
        </a>
      </div>
    </section>
  );
}
