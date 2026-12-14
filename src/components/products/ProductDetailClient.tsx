"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Expand,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import type { Product } from "@/types";
import { BRAND, buildWhatsAppUrl } from "@/config/brand";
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
import { useUI } from "@/context/UIContext";
import { useToast } from "@/components/ui/Toast";
import { ProductCard } from "@/components/products/ProductCard";
import { HeartDivider } from "@/components/ui/Ornaments";

const DETAIL_TABS = [
  { id: "ingredients", label: "Ingredients" },
  { id: "allergens", label: "Allergens" },
  { id: "storage", label: "Shelf Life & Storage" },
  { id: "serving", label: "Serving & Making" },
  { id: "customisation", label: "Customisation" },
] as const;

type DetailTabId = (typeof DETAIL_TABS)[number]["id"];

export function ProductDetailClient({
  product,
  relatedProducts,
}: {
  product: Product;
  relatedProducts: Product[];
}) {
  const router = useRouter();
  const { addItem, openDrawer } = useCart();
  const { setStickyBarActive, keyboardOpen } = useUI();
  const { showToast } = useToast();
  const mobileGalleryRef = useRef<HTMLDivElement | null>(null);

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [
          {
            id: "fallback",
            product_id: product.id,
            url: "/images/products/ragi-chocolate-jaggery-cake.webp",
            alt: product.name,
            sort_order: 0,
          },
        ];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const variants =
    product.variants && product.variants.length > 0
      ? product.variants
      : [
          {
            label: product.serving_size || "Standard Pack",
            price: product.price,
          },
        ];

  const perKg = isPerKgProduct(product);
  const pricePerKg = getPricePerKg(product);

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [weightKg, setWeightKg] = useState(1);
  const [weightInput, setWeightInput] = useState("1");
  const [notes, setNotes] = useState("");
  const [activeTab, setActiveTab] = useState<DetailTabId>("ingredients");
  const [openAccordion, setOpenAccordion] = useState<DetailTabId | null>("ingredients");

  useEffect(() => {
    setStickyBarActive(true);
    return () => setStickyBarActive(false);
  }, [setStickyBarActive]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [lightboxOpen]);

  const applyWeightKg = (nextWeight: number) => {
    const rounded = roundWeightKg(nextWeight);
    setWeightKg(rounded);
    setWeightInput(String(Number(rounded.toFixed(2))));
  };

  const activeVariant = variants[selectedVariantIdx] ?? variants[0];
  const lineSubtotal = perKg
    ? calculateKgCost(pricePerKg, weightKg)
    : activeVariant.price * qty;

  const handleAdd = (goToOrder = false) => {
    if (perKg) {
      const finalWeight = roundWeightKg(weightKg);
      const calculatedCost = calculateKgCost(pricePerKg, finalWeight);
      const label = formatKgVariantLabel(finalWeight, pricePerKg);
      addItem({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: images[0].url,
        variantLabel: label,
        unitPrice: calculatedCost,
        quantity: 1,
        pricingType: "per_kg",
        weightKg: finalWeight,
        pricePerKg,
        notes: notes.trim() || undefined,
      });

      if (goToOrder) {
        showToast(
          `Added ${formatWeightKg(finalWeight)} × ${product.name} (${formatINR(calculatedCost)}) — heading to checkout`
        );
        router.push("/order");
        return;
      }

      showToast(
        `Added ${formatWeightKg(finalWeight)} × ${product.name} (${formatINR(calculatedCost)}) to basket`
      );
      openDrawer();
      return;
    }

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: images[0].url,
      variantLabel: activeVariant.label,
      unitPrice: activeVariant.price,
      quantity: qty,
      notes: notes.trim() || undefined,
    });

    if (goToOrder) {
      showToast(`Added ${qty} × ${product.name} (${activeVariant.label}) — heading to checkout`);
      router.push("/order");
      return;
    }

    showToast(`Added ${qty} × ${product.name} (${activeVariant.label}) to basket`);
    openDrawer();
  };

  const whatsappInquiry = buildWhatsAppUrl(
    perKg
      ? `Hi ${BRAND.name}, I'd like to ask about "${product.name}" (${formatWeightKg(weightKg)} at ${formatINR(pricePerKg)}/kg).`
      : `Hi ${BRAND.name}, I'd like to ask about "${product.name}" (${activeVariant.label}).`
  );

  const renderTabBody = (id: DetailTabId) => {
    if (id === "ingredients") return product.ingredients;
    if (id === "allergens") return product.allergens;
    if (id === "storage") return product.shelf_life;
    if (id === "serving")
      return `${product.serving_size}${product.how_its_made ? ` — ${product.how_its_made}` : ""}`;
    return (
      product.customisation_notes ||
      "Let us know in your order notes if you prefer low sweetness, nut-free preparation, or festive gift wrapping."
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:pt-28 pb-28 md:pb-20 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm text-oat"
        >
          <Link href="/" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center hover:text-cream transition shrink-0">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <Link href="/products" className="inline-flex min-h-[44px] items-center hover:text-cream transition shrink-0">
            Products
          </Link>
          {product.category && (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <Link
                href={`/products?category=${product.category.slug}`}
                className="hidden sm:inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1 hover:text-cream transition shrink-0"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <ChevronRight className="hidden sm:block h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="font-medium text-gold-bright truncate">{product.name}</span>
        </nav>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          {/* Mobile Swipeable Gallery */}
          <div className="md:hidden">
            <div
              ref={mobileGalleryRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                const idx = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
                setActiveImageIdx(idx);
              }}
              className="flex snap-x snap-mandatory overflow-x-auto rounded-3xl border-2 border-gold/45 bg-darker touch-pan-y"
            >
              {images.map((img, idx) => (
                <button
                  key={img.id + idx}
                  type="button"
                  onClick={() => {
                    setActiveImageIdx(idx);
                    setLightboxOpen(true);
                  }}
                  aria-label={`Open full-screen preview for ${product.name} photo ${idx + 1}`}
                  className="relative aspect-square w-full shrink-0 snap-center overflow-hidden"
                >
                  <Image
                    src={img.url}
                    alt={img.alt || product.name}
                    fill
                    sizes="100vw"
                    placeholder="blur"
                    blurDataURL={BLUR_DATA_URL}
                    className="object-cover"
                    priority={idx === 0}
                  />
                  <span className="absolute right-3 top-3 inline-flex min-h-[36px] items-center gap-1 rounded-full border border-gold-bright/50 bg-darker/80 px-3 py-1 text-xs font-medium text-cream">
                    <Expand className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
                    Tap to zoom
                  </span>
                </button>
              ))}
            </div>

            {images.length > 1 && (
              <div className="mt-2.5 flex justify-center gap-2">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`View photo ${idx + 1}`}
                    onClick={() => {
                      setActiveImageIdx(idx);
                      mobileGalleryRef.current?.scrollTo({
                        left: idx * (mobileGalleryRef.current?.clientWidth || 0),
                        behavior: "smooth",
                      });
                    }}
                    className="inline-flex h-11 min-w-[44px] items-center justify-center"
                  >
                    <span
                      className={cn(
                        "block h-2 rounded-full transition-all",
                        idx === activeImageIdx ? "w-6 bg-gold-bright" : "w-2 bg-oat/40"
                      )}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Tablet/Desktop Gallery (unchanged at >=1280px) */}
          <div className="hidden md:block space-y-4">
            <div className="group relative aspect-square overflow-hidden rounded-3xl border-2 border-gold/45 bg-darker shadow-2xl">
              <Image
                src={images[activeImageIdx].url}
                alt={images[activeImageIdx].alt || product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                placeholder="blur"
                blurDataURL={BLUR_DATA_URL}
                className="object-cover transition-transform duration-500 lg:group-hover:scale-108"
                priority
              />
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Open full-screen photo preview"
                className="absolute right-4 top-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gold-bright/50 bg-darker/80 px-3.5 py-2 text-xs font-medium text-cream glass-bar hover:bg-surface transition"
              >
                <Expand className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
                <span>Zoom</span>
              </button>
              {product.is_placeholder_image && (
                <span className="absolute bottom-3 left-3 rounded-full bg-darker/85 px-3 py-1 text-xs text-oat border border-gold/30">
                  Studio showcase photo • Real kitchen batch photo coming soon
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View image ${idx + 1} of ${product.name}`}
                    className={cn(
                      "relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition",
                      idx === activeImageIdx
                        ? "border-gold-bright shadow-lg"
                        : "border-gold/25 opacity-70 hover:opacity-100"
                    )}
                  >
                    <Image
                      src={img.url}
                      alt={img.alt}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Details & Order Controls */}
        <div className="lg:col-span-6 space-y-6">
          <div className="stitched-panel p-5 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-gold/20 border border-gold-bright/40 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold-bright">
                {product.category?.name || "Wholesome Bake"}
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-cream">
                <Star className="h-4 w-4 fill-gold-bright text-gold-bright" aria-hidden="true" />
                {product.rating_avg.toFixed(1)}
                {product.review_count ? (
                  <span className="text-xs text-oat">
                    ({product.review_count} happy families)
                  </span>
                ) : null}
              </span>
            </div>

            <div>
              <h1 className="font-serif text-[clamp(1.85rem,5.5vw,3rem)] font-bold leading-tight text-cream">
                {product.name}
              </h1>
              <p className="mt-2 text-base text-oat leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-cream/30 bg-darker/65 px-3 py-1 text-xs font-medium text-cream"
                >
                  {tag}
                </span>
              ))}
              <span className="rounded-full border border-leaf-badge/70 bg-leaf/60 px-3 py-1 text-xs font-semibold text-cream">
                {product.is_available ? "Freshly Baked to Order" : "Currently Unavailable"}
              </span>
            </div>

            {/* Price & Variant Selector */}
            <div className="rounded-2xl border border-gold/25 bg-darker/65 p-4 space-y-4">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <div>
                  <span className="text-xs uppercase tracking-wider text-oat">
                    {perKg ? "Calculated Cost" : "Estimated Subtotal"}
                  </span>
                  <p className="font-serif text-3xl sm:text-4xl font-bold text-gold-bright">
                    {formatINR(lineSubtotal)}
                  </p>
                </div>
                <span className="text-xs text-oat">
                  {perKg
                    ? `${formatINR(pricePerKg)} / kg × ${formatWeightKg(weightKg)}`
                    : `${formatINR(activeVariant.price)} per ${activeVariant.label}`}
                </span>
              </div>

              {perKg ? (
                <div className="space-y-3">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-oat mb-2">
                      Quick Select Weight
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {[0.25, 0.5, 1, 1.5, 2].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => applyWeightKg(preset)}
                          className={cn(
                            "min-h-[38px] rounded-full border px-3.5 py-1 text-xs font-semibold transition",
                            Math.abs(weightKg - preset) < 0.001
                              ? "border-gold-bright bg-gold text-ink shadow"
                              : "border-gold/35 bg-surface text-cream hover:border-gold-bright"
                          )}
                        >
                          {preset === 0.25
                            ? "0.25 kg (250g)"
                            : preset === 0.5
                              ? "0.5 kg (500g)"
                              : `${preset} kg`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-weight-kg"
                      className="block text-xs font-semibold uppercase tracking-wider text-oat mb-1.5"
                    >
                      Or Enter Weight (kg)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => applyWeightKg(Math.max(0.25, weightKg - 0.25))}
                        aria-label="Decrease weight by 0.25 kg"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-surface text-cream hover:text-gold-bright"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <div className="relative flex-1">
                        <input
                          id="custom-weight-kg"
                          type="number"
                          inputMode="decimal"
                          min={0.1}
                          max={50}
                          step={0.05}
                          value={weightInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setWeightInput(raw);
                            const parsed = Number(raw);
                            if (Number.isFinite(parsed) && parsed >= 0.1 && parsed <= 50) {
                              setWeightKg(roundWeightKg(parsed));
                            }
                          }}
                          onBlur={() => {
                            const parsed = Number(weightInput);
                            applyWeightKg(
                              Number.isFinite(parsed) && parsed >= 0.1 ? parsed : 0.5
                            );
                          }}
                          className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3.5 pr-10 py-2.5 text-base md:text-sm font-bold text-cream tabular-nums"
                        />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-oat">
                          kg
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyWeightKg(Math.min(50, weightKg + 0.25))}
                        aria-label="Increase weight by 0.25 kg"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-surface text-cream hover:text-gold-bright"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="variant-select"
                      className="block text-xs font-semibold uppercase tracking-wider text-oat mb-1.5"
                    >
                      Pack Size / Weight
                    </label>
                    <select
                      id="variant-select"
                      value={selectedVariantIdx}
                      onChange={(e) => setSelectedVariantIdx(Number(e.target.value))}
                      className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3.5 py-2.5 text-base md:text-sm text-cream"
                    >
                      {variants.map((v, idx) => (
                        <option key={v.label} value={idx}>
                          {v.label} — {formatINR(v.price)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-oat mb-1.5">
                      Quantity
                    </span>
                    <div className="inline-flex min-h-[44px] w-full items-center justify-between rounded-xl border border-gold/40 bg-surface px-2">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-cream hover:text-gold-bright"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="font-bold text-base tabular-nums">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(25, q + 1))}
                        aria-label="Increase quantity"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-cream hover:text-gold-bright"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="product-notes"
                  className="block text-xs font-semibold uppercase tracking-wider text-oat mb-1.5"
                >
                  Customisation Notes (Optional)
                </label>
                <input
                  id="product-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={200}
                  placeholder="E.g., Less sweet, nut-free, birthday message on cake..."
                  className="min-h-[44px] w-full rounded-xl border border-gold/35 bg-surface/80 px-3.5 py-2.5 text-base md:text-sm text-cream placeholder:text-oat/55"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => handleAdd(false)}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full border-2 border-gold-bright bg-surface px-6 py-3 text-sm font-bold text-cream hover:bg-surface-hover transition"
              >
                <ShoppingBag className="h-4 w-4 text-gold-bright" aria-hidden="true" />
                <span>Add to Order</span>
              </button>
              <button
                type="button"
                onClick={() => handleAdd(true)}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright px-6 py-3 text-sm font-bold text-ink shadow-xl hover:brightness-110 transition"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Order Now</span>
              </button>
            </div>

            <a
              href={whatsappInquiry}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-leaf-badge/80 bg-leaf/55 px-4 py-2.5 text-xs sm:text-sm font-semibold text-cream hover:bg-leaf-badge transition"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ask on WhatsApp about {product.name}</span>
            </a>

            {/* Why It's Natural Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-leaf-badge/60 bg-leaf/35 px-4 py-3 text-xs text-cream">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4 text-gold-bright shrink-0" aria-hidden="true" />
                Zero Preservatives & No Artificial Colours
              </span>
              <span className="text-oat">{BRAND.fssai.badgeText}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Details: Accordions on mobile (<768px), Tabs on tablet/desktop (md+) */}
      <section className="mt-10 sm:mt-12 stitched-panel p-5 sm:p-8">
        {/* Mobile Accordions */}
        <div className="md:hidden divide-y divide-gold/25">
          {DETAIL_TABS.map((tab) => {
            const isOpen = openAccordion === tab.id;
            return (
              <div key={tab.id} className="py-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`acc-panel-${tab.id}`}
                  onClick={() => setOpenAccordion(isOpen ? null : tab.id)}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 py-2 text-left font-serif text-xl font-bold text-cream"
                >
                  <span>{tab.label}</span>
                  <ChevronDown
                    className={cn(
                      "h-5 w-5 text-gold-bright transition-transform",
                      isOpen && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`acc-panel-${tab.id}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-4 text-sm text-oat leading-relaxed">
                        {renderTabBody(tab.id)}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Tablet/Desktop Tabs */}
        <div className="hidden md:block">
          <div
            role="tablist"
            aria-label="Product nutritional and preparation details"
            className="flex flex-wrap gap-2 border-b border-gold/25 pb-4"
          >
            {DETAIL_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "min-h-[44px] rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition",
                    active
                      ? "bg-cream text-ink shadow"
                      : "bg-darker/70 text-oat hover:text-cream border border-gold/25"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div role="tabpanel" className="pt-5 text-sm sm:text-base text-cream/95 leading-relaxed">
            <h2 className="font-serif text-2xl font-bold text-gold-bright mb-2">
              {DETAIL_TABS.find((t) => t.id === activeTab)?.label}
            </h2>
            <p>{renderTabBody(activeTab)}</p>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 sm:mt-16">
          <HeartDivider />
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-cream text-center mb-8">
            You Might Also Love
          </h2>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((item, idx) => (
              <ProductCard key={item.id} product={item} index={idx} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Action Bar */}
      {!keyboardOpen && !lightboxOpen && (
        <div
          style={{ paddingBottom: "max(0.65rem, env(safe-area-inset-bottom))" }}
          className="fixed inset-x-0 bottom-0 z-[var(--z-sticky-bar)] flex items-center gap-2.5 border-t border-gold-bright/40 bg-darker/95 px-3.5 pt-2.5 shadow-2xl glass-bar md:hidden"
        >
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-oat">Subtotal</p>
            <p className="font-serif text-xl font-bold text-gold-bright leading-none">
              {formatINR(lineSubtotal)}
            </p>
          </div>

          <div className="inline-flex items-center rounded-full border border-gold/40 bg-surface">
            <button
              type="button"
              onClick={() =>
                perKg
                  ? applyWeightKg(Math.max(0.25, weightKg - 0.25))
                  : setQty((q) => Math.max(1, q - 1))
              }
              aria-label={perKg ? "Decrease weight" : "Decrease quantity"}
              className="inline-flex h-11 w-10 items-center justify-center text-cream"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-9 px-1 text-center text-xs font-bold tabular-nums">
              {perKg ? formatWeightKg(weightKg) : qty}
            </span>
            <button
              type="button"
              onClick={() =>
                perKg
                  ? applyWeightKg(Math.min(50, weightKg + 0.25))
                  : setQty((q) => Math.min(25, q + 1))
              }
              aria-label={perKg ? "Increase weight" : "Increase quantity"}
              className="inline-flex h-11 w-10 items-center justify-center text-cream"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleAdd(false)}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-gold to-gold-bright px-4 text-xs font-bold text-ink shadow-lg"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add to Order</span>
          </button>

          <a
            href={whatsappInquiry}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ask on WhatsApp about ${product.name}`}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-leaf-badge text-cream"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </a>
        </div>
      )}

      {/* Lightbox Modal (safe-area close button + swipe navigation + swipe-down to close) */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${product.name} photo lightbox`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            style={{
              paddingTop: "max(1rem, env(safe-area-inset-top))",
              paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
            }}
            className="fixed inset-0 z-[var(--z-modal)] flex flex-col items-center justify-center bg-black/90 p-4 glass-bar"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close lightbox"
              style={{ top: "max(1rem, env(safe-area-inset-top))" }}
              className="absolute right-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold-bright/50 bg-darker text-cream"
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>

            <motion.div
              onClick={(e) => e.stopPropagation()}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 100) setLightboxOpen(false);
              }}
              className="relative h-[70dvh] w-full max-w-3xl overflow-hidden rounded-3xl border-2 border-gold-bright/50 bg-darker"
            >
              <Image
                src={images[activeImageIdx].url}
                alt={images[activeImageIdx].alt || product.name}
                fill
                sizes="95vw"
                className="object-contain"
              />
            </motion.div>

            {images.length > 1 && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-4 flex items-center gap-4"
              >
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx(
                      (i) => (i - 1 + images.length) % images.length
                    )
                  }
                  aria-label="Previous photo"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold-bright/40 bg-darker text-cream"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <span className="text-sm text-oat">
                  {activeImageIdx + 1} / {images.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx((i) => (i + 1) % images.length)
                  }
                  aria-label="Next photo"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold-bright/40 bg-darker text-cream"
                >
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
