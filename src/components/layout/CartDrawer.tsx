"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingBasket, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/components/ui/Toast";
import { BLUR_DATA_URL, formatINR, formatWeightKg, roundWeightKg } from "@/lib/utils";
import { WheatSprig } from "@/components/ui/Ornaments";

export function CartDrawer() {
  const { showToast } = useToast();
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    updateWeightKg,
    removeItem,
    totalItems,
    subtotal,
  } = useCart();

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isDrawerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => closeBtnRef.current?.focus());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isDrawerOpen, closeDrawer]);

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-[var(--z-drawer)] bg-black/65 glass-bar"
            aria-hidden="true"
          />

          {/* Bottom sheet on mobile/tablet (<lg), right drawer on desktop (lg+) */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your Order Basket"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90) closeDrawer();
            }}
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
            className="fixed inset-x-0 bottom-0 z-[var(--z-drawer)] flex max-h-[90dvh] w-full flex-col rounded-t-3xl border-t border-gold-bright/40 bg-darker text-cream shadow-2xl lg:inset-y-0 lg:left-auto lg:right-0 lg:max-h-none lg:max-w-md lg:rounded-none lg:border-t-0 lg:border-l"
          >
            {/* Mobile drag handle */}
            <div className="flex justify-center pt-2.5 pb-1 lg:hidden" aria-hidden="true">
              <span className="h-1.5 w-12 rounded-full bg-gold-bright/45" />
            </div>

            <div className="flex items-center justify-between border-b border-gold/25 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <ShoppingBasket className="h-5 w-5 text-gold-bright" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-bold text-cream">
                  Your Basket ({totalItems})
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Close basket"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold/30 text-oat hover:text-cream hover:bg-surface transition"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-10">
                  <WheatSprig className="w-16 h-6 mb-3 opacity-80" />
                  <p className="font-serif text-2xl text-cream">Your basket is empty</p>
                  <p className="mt-2 max-w-xs text-sm text-oat">
                    Explore our freshly baked millet cakes, brownies, cookies, and healthy snacks.
                  </p>
                  <Link
                    href="/products"
                    onClick={closeDrawer}
                    className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gold-bright px-6 py-2.5 text-sm font-bold text-ink hover:brightness-110 transition"
                  >
                    Browse Our Bakes
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3.5">
                  {items.map((item) => (
                    <li
                      key={item.key}
                      className="flex gap-3 rounded-2xl border border-gold/25 bg-surface/65 p-3"
                    >
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gold/25">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="80px"
                          placeholder="blur"
                          blurDataURL={BLUR_DATA_URL}
                          className="object-cover"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/products/${item.slug}`}
                              onClick={closeDrawer}
                              className="font-serif text-base font-bold text-cream hover:text-gold-bright line-clamp-1"
                            >
                              {item.name}
                            </Link>
                            <p className="text-xs text-oat">{item.variantLabel}</p>
                            {item.notes && (
                              <p className="text-xs text-rose mt-0.5 line-clamp-1">
                                Note: {item.notes}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              removeItem(item.key);
                              showToast(`Removed ${item.name} from your basket`, "info");
                            }}
                            aria-label={`Remove ${item.name}`}
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-oat hover:text-rose transition"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          {item.pricingType === "per_kg" &&
                          typeof item.weightKg === "number" ? (
                            <div className="inline-flex items-center rounded-full border border-gold/35 bg-darker/70">
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.weightKg! <= 0.25) {
                                    removeItem(item.key);
                                    showToast(`Removed ${item.name} from your basket`, "info");
                                  } else {
                                    updateWeightKg(item.key, roundWeightKg(item.weightKg! - 0.25));
                                  }
                                }}
                                aria-label={`Decrease weight of ${item.name}`}
                                className="inline-flex h-11 w-11 items-center justify-center text-cream hover:text-gold-bright"
                              >
                                <Minus className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <span className="min-w-12 px-1 text-center text-sm font-semibold tabular-nums">
                                {formatWeightKg(item.weightKg)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateWeightKg(item.key, roundWeightKg(item.weightKg! + 0.25))
                                }
                                aria-label={`Increase weight of ${item.name}`}
                                className="inline-flex h-11 w-11 items-center justify-center text-cream hover:text-gold-bright"
                              >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center rounded-full border border-gold/35 bg-darker/70">
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.quantity <= 1) {
                                    removeItem(item.key);
                                    showToast(`Removed ${item.name} from your basket`, "info");
                                  } else {
                                    updateQuantity(item.key, item.quantity - 1);
                                  }
                                }}
                                aria-label={`Decrease quantity of ${item.name}`}
                                className="inline-flex h-11 w-11 items-center justify-center text-cream hover:text-gold-bright"
                              >
                                <Minus className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <span className="min-w-6 text-center text-sm font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.key, item.quantity + 1)}
                                aria-label={`Increase quantity of ${item.name}`}
                                className="inline-flex h-11 w-11 items-center justify-center text-cream hover:text-gold-bright"
                              >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                          <span className="font-serif text-lg font-bold text-gold-bright">
                            {formatINR(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-gold/25 bg-surface/55 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between text-sm text-oat">
                  <span>Estimated Subtotal</span>
                  <span className="font-serif text-2xl font-bold text-cream">
                    {formatINR(subtotal)}
                  </span>
                </div>
                <p className="text-xs text-oat/90">
                  No online payment needed. We confirm availability & delivery charges personally by phone or WhatsApp.
                </p>
                <Link
                  href="/order"
                  onClick={closeDrawer}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright py-3 text-sm font-bold text-ink shadow-lg hover:brightness-110 transition"
                >
                  <span>Proceed to Order Request</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
