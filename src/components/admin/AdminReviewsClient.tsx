"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import type { Review } from "@/types";
import { useToast } from "@/components/ui/Toast";

export function AdminReviewsClient() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newRevName, setNewRevName] = useState("");
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevComment, setNewRevComment] = useState("");

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviews");
      if (res.ok) {
        const d = (await res.json()) as { reviews: Review[] };
        setReviews(d.reviews || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/reviews");
        if (res.ok && !cancelled) {
          const d = (await res.json()) as { reviews: Review[] };
          setReviews(d.reviews || []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const updateReview = async (id: string, status: "approved" | "rejected") => {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      await loadReviews();
      showToast(`Review marked as ${status}`);
    } else {
      showToast("Failed to update review.", "error");
    }
  };

  const addOwnerReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRevName.trim() || !newRevComment.trim()) return;
    const res = await fetch("/api/admin/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newRevName.trim(),
        rating: newRevRating,
        comment: newRevComment.trim(),
      }),
    });
    if (res.ok) {
      setNewRevName("");
      setNewRevComment("");
      setNewRevRating(5);
      await loadReviews();
      showToast("Review added & published!");
    } else {
      showToast("Failed to add review.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream">
          Customer Reviews ({reviews.length})
        </h1>
        <p className="text-sm text-oat">
          Approve pending customer feedback or publish verified quotes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            [1, 2, 3].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-2xl bg-surface/60" />
            ))
          ) : reviews.length === 0 ? (
            <div className="stitched-panel p-8 text-center text-oat">
              No reviews yet.
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-gold/30 bg-surface/65 p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-cream">{rev.name}</p>
                    <p className="text-xs text-gold-bright">
                      {rev.rating} ★ • Status: {rev.status.toUpperCase()}
                      {rev.product_name ? ` • ${rev.product_name}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {rev.status !== "approved" && (
                      <button
                        type="button"
                        onClick={() => updateReview(rev.id, "approved")}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-leaf-badge px-4 py-1 text-xs font-bold text-cream"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Approve
                      </button>
                    )}
                    {rev.status !== "rejected" && (
                      <button
                        type="button"
                        onClick={() => updateReview(rev.id, "rejected")}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-rose/60 px-4 py-1 text-xs font-bold text-rose"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-oat">{rev.comment}</p>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={addOwnerReview}
            className="stitched-panel p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-serif text-2xl font-bold text-cream">
              Add Verified Customer Quote
            </h2>
            <div>
              <label htmlFor="owner-rev-name" className="block text-xs text-oat mb-1">
                Customer Name
              </label>
              <input
                id="owner-rev-name"
                type="text"
                required
                placeholder="Customer Name"
                value={newRevName}
                onChange={(e) => setNewRevName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3.5 py-2 text-base sm:text-sm text-cream"
              />
            </div>
            <div>
              <label htmlFor="owner-rev-rating" className="block text-xs text-oat mb-1">
                Rating
              </label>
              <select
                id="owner-rev-rating"
                value={newRevRating}
                onChange={(e) => setNewRevRating(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3.5 py-2 text-base sm:text-sm text-cream"
              >
                {[5, 4, 3].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="owner-rev-comment" className="block text-xs text-oat mb-1">
                Feedback Quote
              </label>
              <textarea
                id="owner-rev-comment"
                rows={3}
                required
                placeholder="Customer feedback..."
                value={newRevComment}
                onChange={(e) => setNewRevComment(e.target.value)}
                className="w-full rounded-xl border border-gold/40 bg-darker px-3.5 py-2 text-base sm:text-sm text-cream"
              />
            </div>
            <button
              type="submit"
              className="min-h-[46px] w-full rounded-full bg-gold-bright py-2.5 text-sm font-bold text-ink"
            >
              Add & Publish Review
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
