"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Category, Product, TagFilter } from "@/types";
import { cn, formatINR, getPricePerKg, isPerKgProduct } from "@/lib/utils";
import { ProductCard } from "@/components/products/ProductCard";
import { WheatSprig } from "@/components/ui/Ornaments";

const DEFAULT_TAGS = [
  "Eggless",
  "Sugar-free",
  "Vegan",
  "Millet-based",
  "Bestseller",
  "New",
];

type SortOption = "popular" | "manual" | "price-asc" | "price-desc" | "newest";

export function ProductsCatalog({
  initialProducts,
  categories,
  tags,
  hideEmptyCategories = false,
  initialCategory = "all",
}: {
  initialProducts: Product[];
  categories: Category[];
  tags?: TagFilter[];
  hideEmptyCategories?: boolean;
  initialCategory?: string;
}) {
  const maxCatalogPrice = useMemo(() => {
    const prices = initialProducts.map((p) =>
      isPerKgProduct(p)
        ? getPricePerKg(p)
        : p.variants?.length
          ? Math.min(...p.variants.map((v) => v.price))
          : p.price
    );
    return Math.max(1000, ...prices);
  }, [initialProducts]);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(maxCatalogPrice);
  const [sortBy, setSortBy] = useState<SortOption>("popular");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(8);

  useEffect(() => {
    if (!mobileFilterOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileFilterOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileFilterOpen]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
    setVisibleCount(8);
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedCategory("all");
    setSelectedTags([]);
    setMaxPrice(maxCatalogPrice);
    setSortBy("popular");
    setVisibleCount(8);
  };

  const activeFilterCount =
    (selectedCategory !== "all" ? 1 : 0) +
    selectedTags.length +
    (maxPrice < maxCatalogPrice ? 1 : 0);

  const getStartingPrice = (p: Product) =>
    isPerKgProduct(p)
      ? getPricePerKg(p)
      : p.variants?.length
        ? Math.min(...p.variants.map((v) => v.price))
        : p.price;

  const availableTags = useMemo(() => {
    if (tags && tags.length > 0) {
      return tags.filter((t) => t.is_visible).map((t) => t.name);
    }
    return DEFAULT_TAGS;
  }, [tags]);

  const productMatchesCategory = (p: Product, catIdentifier: string) => {
    if (p.category_id === catIdentifier || p.category?.slug === catIdentifier) {
      return true;
    }
    if (p.category_ids?.includes(catIdentifier)) return true;
    if (
      p.categories?.some(
        (c) => c.id === catIdentifier || c.slug === catIdentifier
      )
    ) {
      return true;
    }
    return false;
  };

  const visibleCategories = useMemo(() => {
    const base = categories.filter((c) => c.is_visible !== false);
    if (!hideEmptyCategories) return base;
    return base.filter((cat) =>
      initialProducts.some(
        (p) => productMatchesCategory(p, cat.id) || productMatchesCategory(p, cat.slug)
      )
    );
  }, [categories, hideEmptyCategories, initialProducts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProducts
      .filter((p) => {
        if (selectedCategory !== "all") {
          if (!productMatchesCategory(p, selectedCategory)) {
            return false;
          }
        }
        if (selectedTags.length > 0) {
          const hasAll = selectedTags.every((t) => p.tags.includes(t));
          if (!hasAll) return false;
        }
        if (getStartingPrice(p) > maxPrice) {
          return false;
        }
        if (q) {
          const hay = `${p.name} ${p.short_description} ${p.ingredients} ${p.tags.join(" ")} ${p.category?.name ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return getStartingPrice(a) - getStartingPrice(b);
        if (sortBy === "price-desc") return getStartingPrice(b) - getStartingPrice(a);
        if (sortBy === "newest") return b.created_at.localeCompare(a.created_at);
        const orderDiff = (a.sort_order ?? 0) - (b.sort_order ?? 0);
        if (sortBy === "manual") {
          if (orderDiff !== 0) return orderDiff;
        } else if (orderDiff !== 0) {
          return orderDiff;
        }
        const featDiff = Number(b.is_featured) - Number(a.is_featured);
        if (featDiff !== 0) return featDiff;
        return b.rating_avg - a.rating_avg;
      });
  }, [initialProducts, search, selectedCategory, selectedTags, maxPrice, sortBy]);

  const visibleProducts = filtered.slice(0, visibleCount);

  const selectedCategoryName =
    selectedCategory === "all"
      ? null
      : categories.find(
          (c) => c.slug === selectedCategory || c.id === selectedCategory
        )?.name || selectedCategory;

  const FilterPanel = (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="font-serif text-xl font-bold text-gold-bright mb-3">
          Categories
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setVisibleCount(8);
            }}
            className={cn(
              "flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm transition",
              selectedCategory === "all"
                ? "bg-cream font-bold text-ink"
                : "text-oat hover:bg-surface-hover hover:text-cream"
            )}
          >
            <span>All Wholesome Bakes</span>
            <span className="text-xs opacity-75">{initialProducts.length}</span>
          </button>
          {visibleCategories.map((cat) => {
            const count = initialProducts.filter(
              (p) => productMatchesCategory(p, cat.id) || productMatchesCategory(p, cat.slug)
            ).length;
            const active =
              selectedCategory === cat.id || selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setVisibleCount(8);
                }}
                className={cn(
                  "flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm transition",
                  active
                    ? "bg-cream font-bold text-ink"
                    : "text-oat hover:bg-surface-hover hover:text-cream"
                )}
              >
                <span className="text-left">{cat.name}</span>
                <span className="text-xs opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div className="border-t border-gold/20 pt-5">
        <div className="flex items-center justify-between mb-3">
          <label
            htmlFor="price-range-slider"
            className="font-serif text-xl font-bold text-gold-bright"
          >
            Max Price
          </label>
          <span className="rounded-full bg-darker px-3 py-1 text-xs font-bold text-cream border border-gold/30">
            Up to {formatINR(maxPrice)}
          </span>
        </div>
        <input
          id="price-range-slider"
          type="range"
          min={150}
          max={maxCatalogPrice}
          step={10}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value));
            setVisibleCount(8);
          }}
          className="h-11 w-full accent-gold-bright cursor-pointer"
        />
        <div className="mt-1 flex justify-between text-xs text-oat">
          <span>{formatINR(150)}</span>
          <span>{formatINR(maxCatalogPrice)}</span>
        </div>
      </div>

      {/* Dietary & Feature Tags */}
      <div className="border-t border-gold/20 pt-5">
        <h3 className="font-serif text-xl font-bold text-gold-bright mb-3">
          Dietary & Highlights
        </h3>
        <div className="flex flex-wrap gap-2">
          {availableTags.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTag(tag)}
                className={cn(
                  "min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition",
                  active
                    ? "border-gold-bright bg-gold-bright text-ink"
                    : "border-gold/35 bg-darker/60 text-cream hover:border-gold-bright"
                )}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Reset */}
      <button
        type="button"
        onClick={resetFilters}
        className="hidden lg:flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-gold/35 py-2.5 text-xs font-semibold text-oat hover:border-gold-bright hover:text-cream transition"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Reset All Filters</span>
      </button>
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Desktop Left Sidebar (>=1024px) */}
      <aside className="hidden lg:block lg:col-span-3">
        <div className="stitched-panel sticky top-24 p-6">{FilterPanel}</div>
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 space-y-5">
        {/* Top Search, Filter Trigger, Sort & Layout Bar */}
        <div className="glass-surface flex flex-col gap-3 rounded-2xl p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-bright"
              aria-hidden="true"
            />
            <label htmlFor="product-search" className="visually-hidden">
              Search wholesome bakes
            </label>
            <input
              id="product-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(8);
              }}
              placeholder="Search ragi cake, cookies, sugar-free..."
              className="min-h-[44px] w-full rounded-full border border-gold/35 bg-darker/85 py-2.5 pl-10 pr-4 text-base lg:text-sm text-cream placeholder:text-oat/60 focus:border-gold-bright"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex min-h-[44px] lg:hidden items-center gap-2 rounded-full border border-gold-bright/50 bg-darker px-4 py-2 text-xs sm:text-sm font-semibold text-cream active:scale-95 transition"
            >
              <SlidersHorizontal className="h-4 w-4 text-gold-bright" aria-hidden="true" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose px-1.5 text-[11px] font-bold text-ink">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <span className="text-xs sm:text-sm text-oat whitespace-nowrap">
              <strong className="text-cream">{filtered.length}</strong>{" "}
              {filtered.length === 1 ? "bake" : "bakes"}
            </span>

            <label htmlFor="sort-select" className="visually-hidden">
              Sort products
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="min-h-[44px] rounded-full border border-gold/35 bg-darker/90 px-3.5 py-2 text-sm text-cream"
            >
              <option value="popular">Sort: Popularity</option>
              <option value="manual">Sort: Curated Order</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
              <option value="newest">Newest Batches</option>
            </select>

            <div className="inline-flex rounded-full border border-gold/35 bg-darker/75 p-1">
              <button
                type="button"
                onClick={() => setLayout("grid")}
                aria-label="Grid view"
                aria-pressed={layout === "grid"}
                className={cn(
                  "inline-flex h-11 w-11 items-center justify-center rounded-full transition",
                  layout === "grid"
                    ? "bg-gold-bright text-ink"
                    : "text-oat hover:text-cream"
                )}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setLayout("list")}
                aria-label="List view"
                aria-pressed={layout === "list"}
                className={cn(
                  "inline-flex h-11 w-11 items-center justify-center rounded-full transition",
                  layout === "list"
                    ? "bg-gold-bright text-ink"
                    : "text-oat hover:text-cream"
                )}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Active removable filter chips */}
        {activeFilterCount > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 touch-pan-y">
            {selectedCategoryName && (
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-gold-bright/50 bg-darker px-3.5 py-1 text-xs font-semibold text-cream"
              >
                <span>{selectedCategoryName}</span>
                <X className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
              </button>
            )}
            {maxPrice < maxCatalogPrice && (
              <button
                type="button"
                onClick={() => setMaxPrice(maxCatalogPrice)}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-gold-bright/50 bg-darker px-3.5 py-1 text-xs font-semibold text-cream"
              >
                <span>≤ {formatINR(maxPrice)}</span>
                <X className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
              </button>
            )}
            {selectedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-rose/60 bg-darker px-3.5 py-1 text-xs font-semibold text-cream"
              >
                <span>{tag}</span>
                <X className="h-3.5 w-3.5 text-rose" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}

        {/* Product Grid / List (2-col >=360px, 1-col <360px, 3-col tablet/desktop) */}
        {visibleProducts.length === 0 ? (
          <div className="stitched-panel flex flex-col items-center justify-center py-16 px-6 text-center">
            <WheatSprig className="w-16 h-6 mb-3 opacity-80" />
            <h3 className="font-serif text-3xl font-bold text-cream">
              No bakes match those filters
            </h3>
            <p className="mt-2 max-w-md text-sm text-oat">
              Try clearing a dietary tag or raising the price range to explore our full menu of natural millet treats.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 min-h-[44px] rounded-full bg-gold-bright px-6 py-2.5 text-sm font-bold text-ink hover:brightness-110 transition"
            >
              Show All Bakes
            </button>
          </div>
        ) : (
          <div
            className={cn(
              layout === "grid"
                ? "grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5"
                : "flex flex-col gap-4 sm:gap-5"
            )}
          >
            {visibleProducts.map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                index={idx}
                layout={layout}
              />
            ))}
          </div>
        )}

        {/* Load More Pagination */}
        {visibleCount < filtered.length && (
          <div className="pt-4 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 6)}
              className="min-h-[48px] w-full sm:w-auto rounded-full border border-gold-bright/60 bg-surface px-8 py-3 text-sm font-bold text-cream hover:bg-gold-bright hover:text-ink transition"
            >
              Load More Bakes ({filtered.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </div>

      {/* Mobile & Tablet Portrait Bottom Sheet Filter Drawer (<1024px) */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 z-[var(--z-drawer)] bg-black/65 glass-bar lg:hidden"
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filter menu"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 90) setMobileFilterOpen(false);
              }}
              style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
              className="fixed inset-x-0 bottom-0 z-[var(--z-drawer)] flex max-h-[85dvh] flex-col rounded-t-3xl border-t border-gold-bright/40 bg-darker text-cream shadow-2xl lg:hidden"
            >
              <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
                <span className="h-1.5 w-12 rounded-full bg-gold-bright/45" />
              </div>

              <div className="flex items-center justify-between border-b border-gold/25 px-5 py-3">
                <span className="font-serif text-2xl font-bold text-cream">
                  Filter Bakes
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="Close filters"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold/30 text-oat hover:text-cream"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain p-5">
                {FilterPanel}
              </div>

              <div className="flex items-center gap-3 border-t border-gold/25 bg-surface/55 px-5 py-3.5">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[46px] flex-1 rounded-full border border-gold/40 text-sm font-semibold text-cream"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="min-h-[46px] flex-[2] rounded-full bg-gradient-to-r from-gold to-gold-bright text-sm font-bold text-ink shadow-lg"
                >
                  Apply ({filtered.length})
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
