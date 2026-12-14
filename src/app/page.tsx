import React from "react";
import dynamicImport from "next/dynamic";
import { getApprovedReviews, getProducts, getSiteStats } from "@/lib/db";
import { HeroSection } from "@/components/home/HeroSection";
import { TrustMarquee } from "@/components/home/TrustMarquee";

const PromiseSection = dynamicImport(() =>
  import("@/components/home/PromiseSection").then((m) => m.PromiseSection)
);
const FeaturedCarousel = dynamicImport(() =>
  import("@/components/home/FeaturedCarousel").then((m) => m.FeaturedCarousel)
);
const StorySection = dynamicImport(() =>
  import("@/components/home/StorySection").then((m) => m.StorySection)
);
const AchievementsSection = dynamicImport(() =>
  import("@/components/home/AchievementsSection").then((m) => m.AchievementsSection)
);
const HowItWorksSection = dynamicImport(() =>
  import("@/components/home/HowItWorksSection").then((m) => m.HowItWorksSection)
);
const ReviewsCarousel = dynamicImport(() =>
  import("@/components/home/ReviewsCarousel").then((m) => m.ReviewsCarousel)
);
const InstagramStrip = dynamicImport(() =>
  import("@/components/home/InstagramStrip").then((m) => m.InstagramStrip)
);
const FinalCtaSection = dynamicImport(() =>
  import("@/components/home/FinalCtaSection").then((m) => m.FinalCtaSection)
);

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [allProducts, reviews, stats] = await Promise.all([
    getProducts(),
    getApprovedReviews(),
    getSiteStats(),
  ]);

  const featuredProducts = allProducts.filter((p) => p.is_featured);
  const featured =
    featuredProducts.length > 0 ? featuredProducts : allProducts.slice(0, 6);

  return (
    <>
      <HeroSection />
      <TrustMarquee />
      <PromiseSection />
      <FeaturedCarousel products={featured} />
      <StorySection />
      <AchievementsSection stats={stats} />
      <HowItWorksSection />
      <ReviewsCarousel reviews={reviews} />
      <InstagramStrip />
      <FinalCtaSection />
    </>
  );
}
