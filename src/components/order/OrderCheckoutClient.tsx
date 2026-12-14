"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { useToast } from "@/components/ui/Toast";
import { BRAND, buildWhatsAppUrl } from "@/config/brand";
import {
  BLUR_DATA_URL,
  cn,
  formatINR,
  formatWeightKg,
  getTodayIsoDate,
  roundWeightKg,
} from "@/lib/utils";
import {
  orderCheckoutSchema,
  type OrderCheckoutInput,
} from "@/lib/validation";
import type { Order } from "@/types";
import { RibbonTitle, WheatSprig } from "@/components/ui/Ornaments";

const CONFETTI_BITS = Array.from({ length: 20 }).map((_, i) => ({
  id: i,
  left: `${5 + ((i * 4.5) % 90)}%`,
  delay: (i % 5) * 0.1,
  dur: 2.0 + (i % 4) * 0.35,
  color: i % 3 === 0 ? "bg-gold-bright" : i % 3 === 1 ? "bg-rose" : "bg-cream",
  mobile: i % 2 === 0,
}));

const TIME_SLOTS = [
  "Morning (9:00 AM – 12:00 PM)",
  "Afternoon (12:00 PM – 4:00 PM)",
  "Evening (4:00 PM – 7:30 PM)",
] as const;

export function OrderCheckoutClient() {
  const {
    items,
    updateQuantity,
    updateWeightKg,
    removeItem,
    subtotal,
    clearCart,
    hydrated,
  } = useCart();
  const { setStickyBarActive, keyboardOpen } = useUI();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const today = getTodayIsoDate();

  useEffect(() => {
    const active = hydrated && items.length > 0 && !submittedOrder;
    setStickyBarActive(active);
    return () => setStickyBarActive(false);
  }, [hydrated, items.length, submittedOrder, setStickyBarActive]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OrderCheckoutInput>({
    resolver: zodResolver(orderCheckoutSchema),
    defaultValues: {
      customer_name: "",
      phone: "",
      email: "",
      delivery_type: "delivery",
      address: {
        line1: "",
        line2: "",
        city: BRAND.location.city,
        state: BRAND.location.state,
        pinCode: "",
      },
      preferred_date: today,
      preferred_slot: "Evening (4:00 PM – 7:30 PM)",
      notes: "",
      consent: undefined as unknown as true,
      items: [],
      website: "",
    },
  });

  const deliveryType = watch("delivery_type");
  const preferredSlot = watch("preferred_slot");

  const onInvalid = (fieldErrors: FieldErrors<OrderCheckoutInput>) => {
    showToast("Please check the highlighted required order fields.", "error");
    const firstKey = Object.keys(fieldErrors)[0];
    let targetEl: HTMLElement | null = null;
    if (firstKey === "address" && fieldErrors.address) {
      const addrKey = Object.keys(fieldErrors.address)[0];
      targetEl = document.querySelector(`[name="address.${addrKey}"]`);
    } else if (firstKey) {
      targetEl = document.querySelector(`[name="${firstKey}"]`);
    }
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      targetEl.focus({ preventScroll: true });
    }
  };

  const onSubmit = async (formData: OrderCheckoutInput) => {
    setServerError(null);
    const payload: OrderCheckoutInput = {
      ...formData,
      items: items.map((i) => ({
        productId: i.productId,
        slug: i.slug,
        name: i.name,
        variantLabel: i.variantLabel,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        lineTotal: i.unitPrice * i.quantity,
        pricingType: i.pricingType,
        weightKg: i.weightKg,
        pricePerKg: i.pricePerKg,
        notes: i.notes,
        image: i.image,
      })),
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        order?: Order;
        error?: string;
      };
      if (!res.ok || !json.order) {
        const msg =
          json.error ||
          "We could not submit your order right now. Your details are still safe—please retry.";
        setServerError(msg);
        showToast(msg, "error");
        return;
      }
      setSubmittedOrder(json.order);
      clearCart();
      showToast(`Order ${json.order.order_code} submitted successfully!`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      const msg =
        "Network error while submitting your order request. Please check your connection and retry.";
      setServerError(msg);
      showToast(msg, "error");
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    setValue(
      "items",
      items.map((i) => ({
        productId: i.productId,
        slug: i.slug,
        name: i.name,
        variantLabel: i.variantLabel,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        lineTotal: i.unitPrice * i.quantity,
        notes: i.notes,
        image: i.image,
      })),
      { shouldValidate: false }
    );
    return handleSubmit(onSubmit, onInvalid)(e);
  };

  const copyOrderCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      showToast(`Copied order code ${code}`);
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      showToast(`Order code: ${code}`);
    }
  };

  // Success Celebration Screen
  if (submittedOrder) {
    return (
      <div className="relative mx-auto max-w-3xl px-4 pt-24 sm:pt-28 pb-20 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-16 z-30 h-72 overflow-hidden"
        >
          {CONFETTI_BITS.map((bit) => (
            <motion.span
              key={bit.id}
              initial={{ y: -20, opacity: 1, rotate: 0 }}
              animate={{ y: 300, opacity: 0, rotate: 220 }}
              transition={{
                duration: bit.dur,
                delay: bit.delay,
                ease: "easeOut",
              }}
              style={{ left: bit.left }}
              className={cn(
                "absolute h-3 w-3 rounded-full",
                bit.color,
                !bit.mobile && "hidden sm:block"
              )}
            />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0.2, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="stitched-panel p-6 sm:p-12 text-center space-y-6"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-gold-bright bg-leaf-badge text-cream shadow-xl">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>

          <div>
            <p className="font-script text-2xl text-gold-bright">
              Order Request Received!
            </p>
            <h1 className="mt-1 font-serif text-3xl sm:text-5xl font-bold text-cream">
              Thank You, {submittedOrder.customer_name}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-oat wrap-anywhere">
              We have sent your order details to our kitchen and emailed a summary to{" "}
              <strong className="text-cream">{submittedOrder.email}</strong>.
            </p>
          </div>

          <div className="mx-auto max-w-md rounded-2xl border border-gold-bright/50 bg-darker/85 p-5 space-y-2.5">
            <p className="text-xs uppercase tracking-[0.2em] text-oat">
              Your Order Request Code
            </p>
            <button
              type="button"
              onClick={() => copyOrderCode(submittedOrder.order_code)}
              aria-label={`Copy order code ${submittedOrder.order_code}`}
              className="mx-auto inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-gold/40 bg-surface/60 px-4 py-2 font-serif text-2xl sm:text-3xl font-bold text-gold-bright hover:border-gold-bright transition"
            >
              <span data-testid="order-success-code">{submittedOrder.order_code}</span>
              {copiedCode ? (
                <Check className="h-5 w-5 text-leaf-badge" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4 text-oat" aria-hidden="true" />
              )}
            </button>
            <p className="text-xs text-oat">
              Tap code to copy • Preferred Slot: {submittedOrder.preferred_date} •{" "}
              {submittedOrder.preferred_slot}
            </p>
            <p className="text-sm font-semibold text-cream pt-1">
              Estimated Subtotal: {formatINR(submittedOrder.total)}
            </p>
          </div>

          <div className="rounded-2xl border border-gold/25 bg-surface/65 p-5 text-left space-y-2">
            <h2 className="font-serif text-xl font-bold text-gold-bright">
              What happens next?
            </h2>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-oat">
              <li>
                Our baker will call or WhatsApp you on{" "}
                <strong className="text-cream">+91 {submittedOrder.phone}</strong>{" "}
                shortly to confirm batch freshness and delivery charge.
              </li>
              <li>
                No online payment is taken—you pay directly upon confirmation or delivery.
              </li>
              <li>
                Your bakes are freshly prepared from scratch in our kitchen for your chosen slot.
              </li>
            </ol>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3 pt-2">
            <a
              href={buildWhatsAppUrl(
                `Hi ${BRAND.name}, I just submitted order request ${submittedOrder.order_code}. Looking forward to confirming!`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-leaf-badge px-6 py-3 text-sm font-bold text-cream shadow hover:brightness-110 transition"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Chat on WhatsApp</span>
            </a>
            <Link
              href="/products"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-gold-bright/50 bg-surface px-6 py-3 text-sm font-semibold text-cream hover:bg-surface-hover transition"
            >
              <span>Back to Products</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <p className="text-xs text-oat">{BRAND.fssai.badgeText}</p>
        </motion.div>
      </div>
    );
  }

  const SummaryList = (
    <ul className="space-y-3 max-h-[380px] overflow-y-auto overscroll-contain pr-1">
      {items.map((item) => (
        <li
          key={item.key}
          className="flex gap-3 rounded-2xl border border-gold/25 bg-darker/70 p-3"
        >
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-gold/30">
            <Image
              src={item.image}
              alt={item.name}
              fill
              sizes="64px"
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              className="object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className="font-serif text-base font-bold text-cream truncate">
                {item.name}
              </p>
              <button
                type="button"
                onClick={() => removeItem(item.key)}
                aria-label={`Remove ${item.name}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-oat hover:text-rose transition"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-oat">{item.variantLabel}</p>
            {item.notes && (
              <p className="text-xs text-rose mt-0.5">{item.notes}</p>
            )}
            <div className="mt-2 flex items-center justify-between">
              {item.pricingType === "per_kg" && typeof item.weightKg === "number" ? (
                <div className="inline-flex items-center rounded-full border border-gold/30 bg-surface">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.weightKg! <= 0.25) {
                        removeItem(item.key);
                      } else {
                        updateWeightKg(item.key, roundWeightKg(item.weightKg! - 0.25));
                      }
                    }}
                    aria-label={`Decrease ${item.name} weight`}
                    className="inline-flex h-10 w-10 items-center justify-center text-cream"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="px-2 text-xs font-bold tabular-nums">
                    {formatWeightKg(item.weightKg)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateWeightKg(item.key, roundWeightKg(item.weightKg! + 0.25))
                    }
                    aria-label={`Increase ${item.name} weight`}
                    className="inline-flex h-10 w-10 items-center justify-center text-cream"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center rounded-full border border-gold/30 bg-surface">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.key, item.quantity - 1)}
                    aria-label={`Decrease ${item.name} quantity`}
                    className="inline-flex h-10 w-10 items-center justify-center text-cream"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="px-2 text-xs font-bold tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.key, item.quantity + 1)}
                    aria-label={`Increase ${item.name} quantity`}
                    className="inline-flex h-10 w-10 items-center justify-center text-cream"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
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
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:pt-28 pb-28 lg:pb-20 sm:px-6 lg:px-8">
      <div className="mb-8 sm:mb-10">
        <RibbonTitle
          as="h1"
          eyebrow="Personal Kitchen Confirmation"
          title="Your Order Request"
          subtitle="No online payment needed. Review your basket, share your details, and we will call or WhatsApp you personally to confirm."
        />
      </div>

      {!hydrated ? (
        <div className="stitched-panel p-10 text-center text-oat">
          Loading your basket...
        </div>
      ) : items.length === 0 ? (
        <div className="stitched-panel mx-auto max-w-2xl p-8 sm:p-10 text-center space-y-4">
          <WheatSprig className="mx-auto w-16 h-6 opacity-80" />
          <ShoppingBasket
            className="mx-auto h-12 w-12 text-gold-bright"
            aria-hidden="true"
          />
          <h2 className="font-serif text-3xl font-bold text-cream">
            Your basket is currently empty
          </h2>
          <p className="text-sm sm:text-base text-oat">
            Add freshly baked millet cakes, ragi brownies, almond cookies, or traditional sweets to send an order request.
          </p>
          <Link
            href="/products"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright px-7 py-3 text-sm font-bold text-ink shadow-lg hover:brightness-110 transition"
          >
            <span>Explore Our Bakes</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Mobile Collapsible Items Summary at the top */}
          <div className="lg:hidden stitched-panel p-4">
            <button
              type="button"
              aria-expanded={mobileSummaryOpen}
              onClick={() => setMobileSummaryOpen((o) => !o)}
              className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
            >
              <div>
                <span className="font-serif text-xl font-bold text-cream">
                  Your Items ({items.reduce((s, i) => s + i.quantity, 0)})
                </span>
                <span className="ml-2 font-serif text-xl font-bold text-gold-bright">
                  {formatINR(subtotal)}
                </span>
              </div>
              <ChevronDown
                className={cn(
                  "h-5 w-5 text-gold-bright transition-transform",
                  mobileSummaryOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>
            {mobileSummaryOpen && <div className="mt-4">{SummaryList}</div>}
          </div>

          {/* Left: Checkout Form */}
          <form
            id="checkout-order-form"
            onSubmit={handleFormSubmit}
            noValidate
            className="lg:col-span-7 stitched-panel p-5 sm:p-8 space-y-6"
          >
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-cream border-b border-gold/25 pb-3">
              Customer & Delivery Details
            </h2>

            <div className="visually-hidden" aria-hidden="true">
              <label htmlFor="website-hp">Leave this blank</label>
              <input
                id="website-hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                {...register("website")}
              />
            </div>

            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-rose bg-rose/15 p-4 text-sm text-cream"
              >
                <AlertCircle className="h-5 w-5 shrink-0 text-rose mt-0.5" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-semibold">Could not submit request</p>
                  <p className="text-oat mt-0.5">{serverError}</p>
                </div>
              </div>
            )}

            {/* Contact Fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="customer_name"
                  className="block text-sm font-medium text-cream mb-1.5"
                >
                  Full Name <span className="text-rose">*</span>
                </label>
                <input
                  id="customer_name"
                  type="text"
                  autoComplete="name"
                  placeholder="E.g., Divya Lakshmi"
                  aria-invalid={Boolean(errors.customer_name)}
                  {...register("customer_name")}
                  className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-4 py-2.5 text-base lg:text-sm text-cream placeholder:text-oat/50"
                />
                {errors.customer_name && (
                  <p className="mt-1 text-xs text-rose" role="alert">
                    {errors.customer_name.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-cream mb-1.5"
                >
                  Mobile Number (WhatsApp / Call) <span className="text-rose">*</span>
                </label>
                <div className="flex">
                  <span className="inline-flex min-h-[46px] items-center rounded-l-xl border border-r-0 border-gold/40 bg-surface px-3 text-sm font-semibold text-gold-bright">
                    +91
                  </span>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="9876543210"
                    aria-invalid={Boolean(errors.phone)}
                    {...register("phone")}
                    className="min-h-[46px] w-full rounded-r-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream placeholder:text-oat/50"
                  />
                </div>
                {errors.phone && (
                  <p className="mt-1 text-xs text-rose" role="alert">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-cream mb-1.5"
                >
                  Email Address <span className="text-rose">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  {...register("email")}
                  className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-4 py-2.5 text-base lg:text-sm text-cream placeholder:text-oat/50"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose" role="alert">
                    {errors.email.message}
                  </p>
                )}
              </div>
            </div>

            {/* Delivery / Pickup Segmented Control */}
            <div>
              <span className="block text-sm font-medium text-cream mb-2">
                Fulfillment Preference <span className="text-rose">*</span>
              </span>
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-darker/50 p-1.5 border border-gold/25">
                <label
                  className={cn(
                    "flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition",
                    deliveryType === "delivery"
                      ? "bg-gold-bright text-ink shadow-md"
                      : "text-cream hover:bg-surface/60"
                  )}
                >
                  <input
                    type="radio"
                    value="delivery"
                    {...register("delivery_type")}
                    className="visually-hidden"
                  />
                  <span>Home Delivery</span>
                </label>
                <label
                  className={cn(
                    "flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition",
                    deliveryType === "pickup"
                      ? "bg-gold-bright text-ink shadow-md"
                      : "text-cream hover:bg-surface/60"
                  )}
                >
                  <input
                    type="radio"
                    value="pickup"
                    {...register("delivery_type")}
                    className="visually-hidden"
                  />
                  <span>Kitchen Pickup</span>
                </label>
              </div>
              {deliveryType === "pickup" && (
                <p className="mt-2 flex items-start gap-1.5 text-xs text-gold-bright">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Pickup location: {BRAND.location.fullAddress}</span>
                </p>
              )}
            </div>

            {/* Address Fields */}
            <div className="space-y-4">
              <h3 className="font-serif text-xl font-bold text-gold-bright">
                {deliveryType === "delivery"
                  ? "Delivery Address"
                  : "Contact Address (for billing/reference)"}
              </h3>
              <div>
                <label
                  htmlFor="addr-line1"
                  className="block text-sm font-medium text-cream mb-1.5"
                >
                  Address Line 1 <span className="text-rose">*</span>
                </label>
                <input
                  id="addr-line1"
                  type="text"
                  autoComplete="address-line1"
                  placeholder="House/Flat No., Street, Apartment"
                  aria-invalid={Boolean(errors.address?.line1)}
                  {...register("address.line1")}
                  className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-4 py-2.5 text-base lg:text-sm text-cream placeholder:text-oat/50"
                />
                {errors.address?.line1 && (
                  <p className="mt-1 text-xs text-rose" role="alert">
                    {errors.address.line1.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="addr-line2"
                  className="block text-sm font-medium text-cream mb-1.5"
                >
                  Landmark / Area (Optional)
                </label>
                <input
                  id="addr-line2"
                  type="text"
                  autoComplete="address-line2"
                  placeholder="Near landmark or locality"
                  {...register("address.line2")}
                  className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-4 py-2.5 text-base lg:text-sm text-cream placeholder:text-oat/50"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="addr-city"
                    className="block text-sm font-medium text-cream mb-1.5"
                  >
                    City <span className="text-rose">*</span>
                  </label>
                  <input
                    id="addr-city"
                    type="text"
                    autoComplete="address-level2"
                    {...register("address.city")}
                    className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
                  />
                  {errors.address?.city && (
                    <p className="mt-1 text-xs text-rose" role="alert">
                      {errors.address.city.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="addr-state"
                    className="block text-sm font-medium text-cream mb-1.5"
                  >
                    State <span className="text-rose">*</span>
                  </label>
                  <input
                    id="addr-state"
                    type="text"
                    autoComplete="address-level1"
                    {...register("address.state")}
                    className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
                  />
                  {errors.address?.state && (
                    <p className="mt-1 text-xs text-rose" role="alert">
                      {errors.address.state.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="addr-pin"
                    className="block text-sm font-medium text-cream mb-1.5"
                  >
                    PIN Code <span className="text-rose">*</span>
                  </label>
                  <input
                    id="addr-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="632602"
                    autoComplete="postal-code"
                    {...register("address.pinCode")}
                    className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream placeholder:text-oat/50"
                  />
                  {errors.address?.pinCode && (
                    <p className="mt-1 text-xs text-rose" role="alert">
                      {errors.address.pinCode.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Preferred Date & Tap Chip Time Slots */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="preferred_date"
                  className="block text-sm font-medium text-cream mb-1.5"
                >
                  Preferred Date <span className="text-rose">*</span>
                </label>
                <input
                  id="preferred_date"
                  type="date"
                  min={today}
                  {...register("preferred_date")}
                  className="min-h-[46px] w-full sm:max-w-xs rounded-xl border border-gold/40 bg-darker/80 px-4 py-2.5 text-base lg:text-sm text-cream"
                />
                {errors.preferred_date && (
                  <p className="mt-1 text-xs text-rose" role="alert">
                    {errors.preferred_date.message}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-sm font-medium text-cream mb-2">
                  Preferred Time Slot <span className="text-rose">*</span>
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {TIME_SLOTS.map((slot) => {
                    const selected = preferredSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() =>
                          setValue("preferred_slot", slot, { shouldValidate: true })
                        }
                        aria-pressed={selected}
                        className={cn(
                          "min-h-[46px] rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold text-left sm:text-center transition",
                          selected
                            ? "border-gold-bright bg-gold-bright text-ink shadow"
                            : "border-gold/35 bg-darker/75 text-cream hover:border-gold-bright"
                        )}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Special Instructions */}
            <div>
              <label
                htmlFor="order-notes"
                className="block text-sm font-medium text-cream mb-1.5"
              >
                Special Instructions / Dietary Notes
              </label>
              <textarea
                id="order-notes"
                rows={3}
                placeholder="Any allergy alerts, cake message, gift note, or delivery gate instructions..."
                {...register("notes")}
                className="w-full rounded-xl border border-gold/40 bg-darker/80 px-4 py-2.5 text-base lg:text-sm text-cream placeholder:text-oat/50"
              />
            </div>

            {/* Consent Checkbox */}
            <div className="rounded-2xl border border-gold/30 bg-darker/70 p-4">
              <label className="flex min-h-[44px] items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  {...register("consent")}
                  className="mt-1 h-5 w-5 shrink-0 rounded border-gold accent-gold-bright"
                />
                <span className="text-sm text-cream leading-relaxed">
                  I understand the owner will contact me to confirm this order and the final price/delivery charge.
                </span>
              </label>
              {errors.consent && (
                <p className="mt-2 text-xs text-rose" role="alert">
                  {errors.consent.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright py-4 text-base font-bold text-ink shadow-xl hover:brightness-110 disabled:opacity-60 transition"
            >
              {isSubmitting ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              )}
              <span>
                {isSubmitting ? "Sending Order Request..." : "Submit Order Request"}
              </span>
            </button>
          </form>

          {/* Right: Basket Summary (Desktop & Tablet Landscape) */}
          <aside className="hidden lg:block lg:col-span-5 space-y-6">
            <div className="stitched-panel sticky top-24 p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-gold/25 pb-3">
                <h2 className="font-serif text-2xl font-bold text-cream">
                  Basket Summary
                </h2>
                <Link
                  href="/products"
                  className="text-xs font-semibold text-gold-bright hover:underline"
                >
                  + Add more items
                </Link>
              </div>

              {SummaryList}

              <div className="border-t border-gold/25 pt-4 space-y-2">
                <div className="flex items-center justify-between text-sm text-oat">
                  <span>Estimated Items Subtotal</span>
                  <span className="font-serif text-3xl font-bold text-gold-bright">
                    {formatINR(subtotal)}
                  </span>
                </div>
                <p className="text-xs text-oat">
                  Delivery fee (if applicable) will be confirmed personally on call before preparation begins.
                </p>
              </div>

              <div className="rounded-2xl border border-leaf-badge/70 bg-leaf/45 p-4 space-y-2 text-xs text-cream">
                <div className="flex items-center gap-2 font-semibold">
                  <ShieldCheck className="h-4 w-4 text-gold-bright" aria-hidden="true" />
                  <span>{BRAND.fssai.badgeText}</span>
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  {BRAND.phones.map((p) => (
                    <a
                      key={p.raw}
                      href={p.telHref}
                      className="inline-flex items-center gap-1 text-oat hover:text-cream"
                    >
                      <Phone className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
                      {p.display}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Sticky Submit Bar (hidden when keyboard is open) */}
      {hydrated && items.length > 0 && !submittedOrder && !keyboardOpen && (
        <div
          style={{ paddingBottom: "max(0.65rem, env(safe-area-inset-bottom))" }}
          className="fixed inset-x-0 bottom-0 z-[var(--z-sticky-bar)] flex items-center justify-between gap-3 border-t border-gold-bright/40 bg-darker/95 px-4 pt-2.5 shadow-2xl glass-bar lg:hidden"
        >
          <div>
            <p className="text-[11px] uppercase tracking-wider text-oat">Subtotal</p>
            <p className="font-serif text-xl font-bold text-gold-bright leading-none">
              {formatINR(subtotal)}
            </p>
          </div>
          <button
            type="submit"
            form="checkout-order-form"
            disabled={isSubmitting}
            className="flex min-h-[46px] flex-1 max-w-xs items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright px-5 text-sm font-bold text-ink shadow-lg disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isSubmitting ? "Sending..." : "Send Order Request"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
