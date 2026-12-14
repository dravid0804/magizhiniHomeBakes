"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Star } from "lucide-react";
import type { Product } from "@/types";
import {
  BLUR_DATA_URL,
  calculateKgCost,
  cn,
  formatINR,
  formatKgVariantLabel,
  formatWeightKg,
  getPricePerKg,
  isPerKgProduct,
  roundWeightKg,
} from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/components/ui/Toast";

export function ProductCard({
  product,
  index = 0,
  layout = "grid",
}: {
  product: Product;
  index?: number;
  layout?: "grid" | "list";
}) {
  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();
  const perKg = isPerKgProduct(product);
  const pricePerKg = getPricePerKg(product);
  const [qty, setQty] = useState(1);
  const [weightKg, setWeightKg] = useState(0.5);

  const primaryImg =
    product.images?.[0]?.url || "/images/products/ragi-chocolate-jaggery-cake.webp";
  const secondaryImg = product.images?.[1]?.url;

  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
  const minPrice = perKg
    ? pricePerKg
    : hasVariants
      ? Math.min(...product.variants.map((v) => v.price))
      : product.price;
  const defaultVariant = !perKg && hasVariants ? product.variants[0] : null;
  const kgCost = calculateKgCost(pricePerKg, weightKg);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (perKg) {
      addItem({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: primaryImg,
        variantLabel: formatKgVariantLabel(weightKg, pricePerKg),
        unitPrice: kgCost,
        quantity: 1,
        pricingType: "per_kg",
        weightKg,
        pricePerKg,
      });
      showToast(
        `Added ${formatWeightKg(weightKg)} × ${product.name} (${formatINR(kgCost)}) to your basket`
      );
      openDrawer();
      return;
    }

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: primaryImg,
      variantLabel: defaultVariant ? defaultVariant.label : product.serving_size || "Standard",
      unitPrice: defaultVariant ? defaultVariant.price : product.price,
      quantity: qty,
    });
    showToast(`Added ${qty} × ${product.name} to your basket`);
    openDrawer();
  };

  const badgeTag = product.tags.find((t) =>
    ["Bestseller", "New", "Sugar-free", "Vegan"].includes(t)
  );

  return (
    <motion.article
      initial={{ opacity: 0.96, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.02, 0.12) }}
      className={cn(
        "group relative flex overflow-hidden rounded-2xl sm:rounded-[22px] border border-gold/35 bg-surface/75 glass-bar transition-all duration-300",
        "lg:hover:-translate-y-1 lg:hover:border-gold-bright/70 lg:hover:shadow-[0_18px_40px_-14px_rgba(227,170,82,0.28)]",
        layout === "list" ? "flex-row" : "flex-col"
      )}
    >
      {/* Dotted stitched cream inner border */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[5px] sm:inset-[6px] z-20 rounded-[12px] sm:rounded-[17px] border border-dashed border-cream/30 lg:group-hover:border-gold-bright/45 transition-colors"
      />

      {/* Image Container */}
      <Link
        href={`/products/${product.slug}`}
        className={cn(
          "relative block overflow-hidden bg-darker shrink-0",
          layout === "list"
            ? "w-28 min-[400px]:w-36 sm:w-64 aspect-[4/5] sm:aspect-[4/3]"
            : "aspect-[4/5] sm:aspect-[4/3] w-full"
        )}
      >
        <Image
          src={primaryImg}
          alt={product.images?.[0]?.alt || product.name}
          fill
          priority={index < 2}
          sizes={
            layout === "list"
              ? "(max-width: 640px) 144px, 256px"
              : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          }
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          className={cn(
            "object-cover transition-all duration-500 lg:group-hover:scale-105",
            secondaryImg && "lg:group-hover:opacity-0"
          )}
        />
        {secondaryImg && (
          <Image
            src={secondaryImg}
            alt={`${product.name} alternate view`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="hidden lg:block object-cover opacity-0 scale-105 transition-all duration-500 lg:group-hover:opacity-100 lg:group-hover:scale-100"
          />
        )}

        {/* Top Ribbon Badges */}
        <div className="absolute left-2 top-2 sm:left-3 sm:top-3 z-10 flex flex-wrap gap-1">
          {badgeTag && (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-bold tracking-wide shadow-md",
                badgeTag === "Bestseller"
                  ? "bg-gold-bright text-ink"
                  : badgeTag === "New"
                  ? "bg-rose text-ink"
                  : "bg-leaf-badge text-cream"
              )}
            >
              {badgeTag}
            </span>
          )}
          {product.tags.includes("Eggless") && (
            <span className="hidden sm:inline-block rounded-full border border-cream/40 bg-darker/80 px-2.5 py-0.5 text-[11px] font-medium text-cream">
              Eggless
            </span>
          )}
        </div>
      </Link>

      {/* Details BELOW the image */}
      <div className="relative z-10 flex flex-1 flex-col justify-between p-3 sm:p-5 min-w-0">
        <div>
          <div className="flex items-center justify-between gap-1.5 text-xs text-oat">
            <span className="uppercase tracking-wider text-gold-bright/90 font-medium truncate text-[11px] sm:text-xs">
              {product.category?.name || "Wholesome Bake"}
            </span>
            <span className="inline-flex items-center gap-0.5 font-medium text-cream shrink-0">
              <Star className="h-3.5 w-3.5 fill-gold-bright text-gold-bright" aria-hidden="true" />
              {product.rating_avg.toFixed(1)}
            </span>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="mt-1 inline-flex min-h-[44px] items-start w-full"
          >
            <h3 className="font-serif text-base sm:text-xl lg:text-2xl font-bold leading-snug text-cream lg:group-hover:text-gold-bright transition-colors line-clamp-2">
              {product.name}
            </h3>
          </Link>

          <p className="hidden sm:block mt-1 text-sm text-oat line-clamp-1">
            {product.short_description}
          </p>
        </div>

        <div className="mt-2 sm:mt-4 pt-2.5 sm:pt-3 border-t border-gold/20 space-y-2.5">
          <div className="flex items-baseline justify-between gap-1.5 flex-wrap">
            <div>
              <span className="hidden sm:inline text-xs text-oat">
                {!perKg && hasVariants && product.variants.length > 1 ? "Starting at " : ""}
              </span>
              <span className="font-serif text-lg sm:text-2xl font-bold text-gold-bright">
                {formatINR(minPrice)}
              </span>
              {perKg && (
                <span className="ml-1 text-xs font-medium text-oat">/ kg</span>
              )}
            </div>
            {perKg ? (
              <span className="text-[11px] sm:text-xs font-semibold text-cream/90 truncate">
                {formatWeightKg(weightKg)} = {formatINR(kgCost)}
              </span>
            ) : (
              defaultVariant && (
                <span className="text-[11px] sm:text-xs text-oat truncate">
                  {defaultVariant.label}
                </span>
              )
            )}
          </div>

          <div className="flex flex-col min-[430px]:flex-row items-stretch min-[430px]:items-center gap-2">
            {perKg ? (
              <div className="inline-flex items-center justify-between rounded-full border border-gold/35 bg-darker/65">
                <button
                  type="button"
                  onClick={() => setWeightKg((w) => roundWeightKg(Math.max(0.25, w - 0.25)))}
                  aria-label={`Decrease weight for ${product.name}`}
                  className="inline-flex h-11 w-10 sm:w-11 items-center justify-center text-cream hover:text-gold-bright active:scale-95 transition"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-12 px-1 text-center text-xs font-bold tabular-nums text-cream">
                  {formatWeightKg(weightKg)}
                </span>
                <button
                  type="button"
                  onClick={() => setWeightKg((w) => roundWeightKg(Math.min(25, w + 0.25)))}
                  aria-label={`Increase weight for ${product.name}`}
                  className="inline-flex h-11 w-10 sm:w-11 items-center justify-center text-cream hover:text-gold-bright active:scale-95 transition"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center justify-between rounded-full border border-gold/35 bg-darker/65">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label={`Decrease quantity for ${product.name}`}
                  className="inline-flex h-11 w-11 items-center justify-center text-cream hover:text-gold-bright active:scale-95 transition"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-5 text-center text-xs font-bold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(25, q + 1))}
                  aria-label={`Increase quantity for ${product.name}`}
                  className="inline-flex h-11 w-11 items-center justify-center text-cream hover:text-gold-bright active:scale-95 transition"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleAdd}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-gold to-gold-bright px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-ink shadow-md hover:brightness-110 active:scale-95 transition"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Add</span>
              <span className="hidden sm:inline">to Order</span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
