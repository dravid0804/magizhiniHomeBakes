"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Quote, Send, Star } from "lucide-react";
import type { Product, Review } from "@/types";
import { cn, getInitials } from "@/lib/utils";
import { reviewSubmitSchema } from "@/lib/validation";
import { useToast } from "@/components/ui/Toast";
import type { z } from "zod";

type ReviewFormValues = z.infer<typeof reviewSubmitSchema>;

export function ReviewsClient({
  initialReviews,
  products,
}: {
  initialReviews: Review[];
  products: Product[];
}) {
  const { showToast } = useToast();
  const [starFilter, setStarFilter] = useState<number>(0);
  const [submitted, setSubmitted] = useState(false);

  const filtered = useMemo(() => {
    if (starFilter === 0) return initialReviews;
    return initialReviews.filter((r) => r.rating >= starFilter);
  }, [initialReviews, starFilter]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSubmitSchema),
    defaultValues: {
      name: "",
      rating: 5,
      comment: "",
      product_id: "",
      website: "",
    },
  });

  const currentRating = watch("rating");

  const onInvalid = () => {
    showToast("Please fill in your name and a short review before submitting.", "error");
  };

  const onSubmit = async (data: ReviewFormValues) => {
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          product_id: data.product_id || null,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        showToast(json.error || "Could not submit review.", "error");
        return;
      }
      setSubmitted(true);
      reset();
      showToast("Review submitted! It will appear once approved by our baker.");
    } catch {
      showToast("Network error while submitting review.", "error");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
      {/* Left: Reviews Feed + Horizontally Scrollable Star Filter Chips */}
      <div className="lg:col-span-7 space-y-5">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 touch-pan-y">
          {[
            { val: 0, label: `All (${initialReviews.length})` },
            { val: 5, label: "5 Stars" },
            { val: 4, label: "4+ Stars" },
            { val: 3, label: "3+ Stars" },
          ].map((btn) => (
            <button
              key={btn.val}
              type="button"
              onClick={() => setStarFilter(btn.val)}
              aria-pressed={starFilter === btn.val}
              className={cn(
                "min-h-[44px] shrink-0 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition",
                starFilter === btn.val
                  ? "border-gold-bright bg-cream text-ink"
                  : "border-gold/35 bg-darker/70 text-cream hover:border-gold-bright"
              )}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1">
          {filtered.map((rev) => (
            <article key={rev.id} className="stitched-panel p-5 sm:p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-gold-bright bg-rose text-sm font-bold text-ink">
                    {getInitials(rev.name)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-serif text-xl font-bold text-cream truncate">
                      {rev.name}
                    </h2>
                    {rev.product_name && (
                      <p className="text-xs text-gold-bright truncate">
                        {rev.product_name}
                      </p>
                    )}
                  </div>
                </div>
                <div
                  role="img"
                  className="flex shrink-0 items-center gap-0.5"
                  aria-label={`${rev.rating} out of 5 stars`}
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < rev.rating
                          ? "fill-gold-bright text-gold-bright"
                          : "text-oat/30"
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-2.5 text-sm sm:text-base text-cream/95 leading-relaxed">
                <Quote
                  className="h-4 w-4 shrink-0 text-gold-bright/60 mt-1"
                  aria-hidden="true"
                />
                <p>{rev.comment}</p>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Right: Write a Review Form */}
      <aside className="lg:col-span-5">
        <div className="stitched-panel sticky top-24 p-5 sm:p-7 space-y-5">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-cream">
            Share Your Experience
          </h2>
          <p className="text-xs sm:text-sm text-oat">
            Tried our millet cakes, brownies, or laddoos? Leave a review below—once verified, it appears right here!
          </p>

          {submitted && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-leaf-badge bg-leaf/50 p-4 text-sm text-cream">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-gold-bright mt-0.5" aria-hidden="true" />
              <span>
                Thank you! Your review is saved as pending and will be published once the owner approves it.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-4">
            <div className="visually-hidden" aria-hidden="true">
              <input type="text" tabIndex={-1} {...register("website")} />
            </div>

            <div>
              <label
                htmlFor="rev-name"
                className="block text-sm font-medium text-cream mb-1"
              >
                Your Name <span className="text-rose">*</span>
              </label>
              <input
                id="rev-name"
                type="text"
                autoComplete="name"
                placeholder="E.g., Kavitha M."
                {...register("name")}
                className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream placeholder:text-oat/50"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-rose">{errors.name.message}</p>
              )}
            </div>

            <div>
              <span className="block text-sm font-medium text-cream mb-1.5">
                Rating <span className="text-rose">*</span>
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setValue("rating", star)}
                    aria-label={`Rate ${star} stars`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl transition hover:scale-110 active:scale-95"
                  >
                    <Star
                      className={`h-7 w-7 ${
                        star <= currentRating
                          ? "fill-gold-bright text-gold-bright"
                          : "text-oat/35"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="rev-product"
                className="block text-sm font-medium text-cream mb-1"
              >
                Which bake did you try? (Optional)
              </label>
              <select
                id="rev-product"
                {...register("product_id")}
                className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
              >
                <option value="">General Kitchen Experience</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rev-comment"
                className="block text-sm font-medium text-cream mb-1"
              >
                Your Review <span className="text-rose">*</span>
              </label>
              <textarea
                id="rev-comment"
                rows={4}
                placeholder="Tell other families what you loved..."
                {...register("comment")}
                className="w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream placeholder:text-oat/50"
              />
              {errors.comment && (
                <p className="mt-1 text-xs text-rose">{errors.comment.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright py-3 text-sm font-bold text-ink shadow-lg hover:brightness-110 disabled:opacity-60 transition"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{isSubmitting ? "Submitting..." : "Submit Review"}</span>
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
