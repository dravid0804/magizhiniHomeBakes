import React from "react";
import type { Metadata } from "next";
import { getApprovedReviews, getProducts } from "@/lib/db";
import { BRAND } from "@/config/brand";
import { RibbonTitle } from "@/components/ui/Ornaments";
import { ReviewsClient } from "@/components/reviews/ReviewsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customer Reviews",
  description: `Read verified family reviews and share your experience with ${BRAND.name}.`,
};

export default async function ReviewsPage() {
  const [reviews, products] = await Promise.all([
    getApprovedReviews(),
    getProducts(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-20 sm:px-6 lg:px-8 space-y-12">
      <RibbonTitle
        as="h1"
        eyebrow="Customer Stories"
        title="Reviews & Testimonials"
        subtitle="Real stories from families who chose natural, preservative-free home baking."
      />
      <ReviewsClient initialReviews={reviews} products={products} />
    </div>
  );
}
