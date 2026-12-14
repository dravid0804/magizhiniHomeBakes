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
  Edit3,
  Expand,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { Category, Product } from "@/types";
import { BRAND, buildWhatsAppUrl } from "@/config/brand";
import { BLUR_DATA_URL, cn, formatINR, slugify } from "@/lib/utils";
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

async function compressImageBeforeUpload(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 450 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/webp", 0.86)
    );
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), {
      type: "image/webp",
    });
  } catch {
    return file;
  }
}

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

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const [activeTab, setActiveTab] = useState<DetailTabId>("ingredients");
  const [openAccordion, setOpenAccordion] = useState<DetailTabId | null>("ingredients");

  // Owner quick-upload & edit drawer right inside this dessert page
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [ownerAuthed, setOwnerAuthed] = useState(false);
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [ownerLoginErr, setOwnerLoginErr] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editState, setEditState] = useState({
    name: product.name,
    slug: product.slug,
    short_description: product.short_description,
    description: product.description,
    price: product.price,
    category_id: product.category_id,
    ingredients: product.ingredients,
    allergens: product.allergens,
    shelf_life: product.shelf_life,
    serving_size: product.serving_size,
    how_its_made: product.how_its_made || "",
    customisation_notes: product.customisation_notes || "",
    images: images.map((im, i) => ({
      id: im.id === "fallback" ? undefined : im.id,
      url: im.url,
      alt: im.alt,
      sort_order: i,
    })),
  });

  useEffect(() => {
    setStickyBarActive(true);
    return () => setStickyBarActive(false);
  }, [setStickyBarActive]);

  useEffect(() => {
    if (!lightboxOpen && !ownerModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setOwnerModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [lightboxOpen, ownerModalOpen]);

  const activeVariant = variants[selectedVariantIdx] ?? variants[0];
  const lineSubtotal = activeVariant.price * qty;

  const handleAdd = (goToOrder = false) => {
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
      router.push("/order");
      return;
    }

    showToast(`Added ${qty} × ${product.name} (${activeVariant.label}) to basket`);
    openDrawer();
  };

  const whatsappInquiry = buildWhatsAppUrl(
    `Hi ${BRAND.name}, I'd like to ask about "${product.name}" (${activeVariant.label}).`
  );

  const openOwnerEditor = async () => {
    setOwnerModalOpen(true);
    try {
      const [sessRes, catRes] = await Promise.all([
        fetch("/api/admin/session"),
        fetch("/api/products"),
      ]);
      const sess = (await sessRes.json()) as { authenticated?: boolean };
      setOwnerAuthed(Boolean(sess.authenticated));
      if (catRes.ok) {
        const catData = (await catRes.json()) as { categories: Category[] };
        setCategories(catData.categories || []);
      }
    } catch {
      setOwnerAuthed(false);
    }
  };

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerLoginErr(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ownerEmail, password: ownerPassword }),
    });
    const json = (await res.json()) as { authenticated?: boolean; error?: string };
    if (!res.ok || !json.authenticated) {
      setOwnerLoginErr(json.error || "Invalid credentials.");
      return;
    }
    setOwnerAuthed(true);
    showToast("Owner authenticated — you can now upload photos & edit details.");
  };

  const handleOwnerPhotoUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploadingPhoto(true);
    try {
      const nextImages = [...editState.images];
      for (const rawFile of Array.from(files)) {
        const compressed = await compressImageBeforeUpload(rawFile);
        const fd = new FormData();
        fd.append("file", compressed);
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const json = (await res.json()) as { url?: string; error?: string };
        if (res.ok && json.url) {
          nextImages.push({
            id: undefined,
            url: json.url,
            alt: editState.name,
            sort_order: nextImages.length,
          });
        } else {
          showToast(json.error || "Failed to upload photo.", "error");
        }
      }
      setEditState((s) => ({ ...s, images: nextImages }));
      showToast("Photo uploaded! Click Save Changes to publish.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveDessertDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: product.id,
          name: editState.name,
          slug: editState.slug || slugify(editState.name),
          short_description: editState.short_description,
          description: editState.description,
          price: Number(editState.price),
          variants: product.variants || [],
          category_id: editState.category_id,
          tags: product.tags || [],
          ingredients: editState.ingredients,
          allergens: editState.allergens,
          shelf_life: editState.shelf_life,
          serving_size: editState.serving_size,
          how_its_made: editState.how_its_made,
          customisation_notes: editState.customisation_notes,
          is_featured: product.is_featured,
          is_available: product.is_available,
          images: editState.images.map((im, i) => ({ ...im, sort_order: i })),
        }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        showToast(j.error || "Could not save changes.", "error");
        return;
      }
      setOwnerModalOpen(false);
      showToast("Dessert photo & details updated!");
      router.refresh();
    } finally {
      setSavingEdit(false);
    }
  };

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
      {/* Breadcrumbs + Owner Upload/Edit Trigger */}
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

        <button
          type="button"
          onClick={openOwnerEditor}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gold/40 bg-darker/75 px-3.5 py-2 text-xs font-semibold text-cream hover:border-gold-bright transition shrink-0"
        >
          <Edit3 className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
          <span>Owner: Edit / Upload Photo</span>
        </button>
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
                    Estimated Subtotal
                  </span>
                  <p className="font-serif text-3xl sm:text-4xl font-bold text-gold-bright">
                    {formatINR(lineSubtotal)}
                  </p>
                </div>
                <span className="text-xs text-oat">
                  {formatINR(activeVariant.price)} per {activeVariant.label}
                </span>
              </div>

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
      {!keyboardOpen && !lightboxOpen && !ownerModalOpen && (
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
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="inline-flex h-11 w-11 items-center justify-center text-cream"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-5 text-center text-xs font-bold tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(25, q + 1))}
              aria-label="Increase quantity"
              className="inline-flex h-11 w-11 items-center justify-center text-cream"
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

      {/* Owner Upload Photo & Edit Dessert Details Sheet/Modal */}
      <AnimatePresence>
        {ownerModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Upload dessert image and edit details"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[var(--z-modal)] flex items-end sm:items-center justify-center bg-black/75 sm:p-4 glass-bar"
          >
            <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-3xl sm:rounded-3xl border border-gold-bright/50 bg-darker text-cream shadow-2xl">
              <div className="flex items-center justify-between border-b border-gold/25 px-5 py-4">
                <h2 className="font-serif text-2xl font-bold">
                  Upload Photo & Edit Dessert Details
                </h2>
                <button
                  type="button"
                  onClick={() => setOwnerModalOpen(false)}
                  aria-label="Close editor"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-oat hover:text-cream"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
                {!ownerAuthed ? (
                  <form onSubmit={handleOwnerLogin} className="space-y-4">
                    <p className="text-sm text-oat">
                      Sign in with your owner credentials to upload real photos and update details for <strong>{product.name}</strong>.
                    </p>
                    {ownerLoginErr && (
                      <p className="rounded-xl border border-rose bg-rose/15 p-3 text-xs text-cream">
                        {ownerLoginErr}
                      </p>
                    )}
                    <div>
                      <label className="block text-xs text-oat mb-1">Owner Email</label>
                      <input
                        type="email"
                        required
                        value={ownerEmail}
                        onChange={(e) => setOwnerEmail(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3.5 py-2 text-base sm:text-sm text-cream"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-oat mb-1">Password</label>
                      <input
                        type="password"
                        required
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3.5 py-2 text-base sm:text-sm text-cream"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[46px] w-full rounded-full bg-gradient-to-r from-gold to-gold-bright text-sm font-bold text-ink"
                    >
                      Sign In & Edit Dessert
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleSaveDessertDetails} className="space-y-4">
                    <div>
                      <label className="block text-xs text-oat mb-1.5">
                        Upload Dessert Photos (camera or gallery)
                      </label>
                      <label className="flex min-h-[76px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gold/45 bg-surface/55 p-4 text-center">
                        <UploadCloud className="h-6 w-6 text-gold-bright mb-1" aria-hidden="true" />
                        <span className="text-xs text-cream">
                          {uploadingPhoto ? "Uploading & optimizing..." : "Tap to select or capture photo(s)"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => void handleOwnerPhotoUpload(e.target.files)}
                          className="visually-hidden"
                        />
                      </label>

                      {editState.images.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2.5">
                          {editState.images.map((im, idx) => (
                            <div key={im.url + idx} className="relative rounded-xl border border-gold/40 p-1 bg-surface">
                              <div className="relative h-16 w-16 overflow-hidden rounded-lg">
                                <Image src={im.url} alt={im.alt} fill sizes="64px" className="object-cover" />
                              </div>
                              <button
                                type="button"
                                aria-label="Remove image"
                                onClick={() =>
                                  setEditState((s) => ({
                                    ...s,
                                    images: s.images.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="absolute -right-2 -top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-rose text-ink shadow"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs text-oat mb-1">Dessert Name</label>
                        <input
                          type="text"
                          required
                          value={editState.name}
                          onChange={(e) => setEditState({ ...editState, name: e.target.value })}
                          className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base sm:text-sm text-cream"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-oat mb-1">Base Price (₹)</label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={editState.price}
                          onChange={(e) => setEditState({ ...editState, price: Number(e.target.value) })}
                          className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base sm:text-sm text-cream"
                        />
                      </div>
                    </div>

                    {categories.length > 0 && (
                      <div>
                        <label className="block text-xs text-oat mb-1">Category</label>
                        <select
                          value={editState.category_id}
                          onChange={(e) => setEditState({ ...editState, category_id: e.target.value })}
                          className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base sm:text-sm text-cream"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs text-oat mb-1">Short Highlight</label>
                      <input
                        type="text"
                        required
                        value={editState.short_description}
                        onChange={(e) =>
                          setEditState({ ...editState, short_description: e.target.value })
                        }
                        className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base sm:text-sm text-cream"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-oat mb-1">Full Description</label>
                      <textarea
                        rows={3}
                        required
                        value={editState.description}
                        onChange={(e) =>
                          setEditState({ ...editState, description: e.target.value })
                        }
                        className="w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base sm:text-sm text-cream"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs text-oat mb-1">Ingredients</label>
                        <textarea
                          rows={2}
                          required
                          value={editState.ingredients}
                          onChange={(e) =>
                            setEditState({ ...editState, ingredients: e.target.value })
                          }
                          className="w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base sm:text-sm text-cream"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-oat mb-1">Allergens</label>
                        <textarea
                          rows={2}
                          required
                          value={editState.allergens}
                          onChange={(e) =>
                            setEditState({ ...editState, allergens: e.target.value })
                          }
                          className="w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base sm:text-sm text-cream"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-oat mb-1">Shelf Life</label>
                        <input
                          type="text"
                          required
                          value={editState.shelf_life}
                          onChange={(e) =>
                            setEditState({ ...editState, shelf_life: e.target.value })
                          }
                          className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base sm:text-sm text-cream"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-oat mb-1">Serving Size</label>
                        <input
                          type="text"
                          required
                          value={editState.serving_size}
                          onChange={(e) =>
                            setEditState({ ...editState, serving_size: e.target.value })
                          }
                          className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base sm:text-sm text-cream"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-gold to-gold-bright text-sm font-bold text-ink shadow-lg"
                    >
                      {savingEdit ? "Saving..." : "Save Photo & Details"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
