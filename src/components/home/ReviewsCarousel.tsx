"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { ArrowLeft, ArrowRight, Quote, Star } from "lucide-react";
import type { Review } from "@/types";
import { getInitials } from "@/lib/utils";
import { RibbonTitle } from "@/components/ui/Ornaments";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";

export function ReviewsCarousel({ reviews }: { reviews: Review[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { amount: 0.2 });
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (reviews.length <= 1 || paused || !inView) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % reviews.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [reviews.length, paused, inView]);

  if (reviews.length === 0) return null;

  const current = reviews[active % reviews.length];
  const isExpanded = expandedId === current.id;
  const isLong = current.comment.length > 170;

  const prevSlide = () =>
    setActive((prev) => (prev - 1 + reviews.length) % reviews.length);
  const nextSlide = () => setActive((prev) => (prev + 1) % reviews.length);

  return (
    <section
      ref={sectionRef}
      className="mx-auto max-w-5xl px-4 py-14 sm:px-6 md:py-20 lg:px-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <ScrollReveal>
        <RibbonTitle
          eyebrow="Warm Words"
          title="Loved By Families"
          subtitle="Real feedback from parents, grandparents, and healthy snack lovers."
        />
      </ScrollReveal>

      <div className="relative mt-10 sm:mt-12">
        <div className="stitched-panel overflow-hidden px-5 py-8 sm:px-14 sm:py-12 text-center">
          <Quote
            className="mx-auto mb-3 sm:mb-4 h-8 w-8 sm:h-9 sm:w-9 text-gold-bright/55"
            aria-hidden="true"
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0.2, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0.2, x: -20 }}
              transition={{ duration: 0.3 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.x < -45) nextSlide();
                if (info.offset.x > 45) prevSlide();
              }}
              className="cursor-grab active:cursor-grabbing touch-pan-y"
            >
              <div
                role="img"
                className="mb-4 flex justify-center gap-1"
                aria-label={`${current.rating} out of 5 stars`}
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-5 w-5 ${
                      i < current.rating
                        ? "fill-gold-bright text-gold-bright"
                        : "text-oat/30"
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>

              <blockquote
                className={`mx-auto max-w-2xl font-serif text-lg sm:text-2xl italic leading-relaxed text-cream text-pretty ${
                  !isExpanded && isLong ? "line-clamp-4 sm:line-clamp-none" : ""
                }`}
              >
                &ldquo;{current.comment}&rdquo;
              </blockquote>

              {isLong && (
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : current.id)}
                  className="mt-2 inline-flex min-h-[44px] items-center px-3 text-xs font-semibold text-gold-bright underline sm:hidden"
                >
                  {isExpanded ? "Show less" : "Read more"}
                </button>
              )}

              <div className="mt-5 sm:mt-6 flex flex-col items-center gap-1.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-gold-bright bg-rose text-sm font-bold text-ink shadow-md">
                  {getInitials(current.name)}
                </div>
                <p className="font-semibold text-cream">{current.name}</p>
                {current.product_name && (
                  <p className="text-xs text-gold-bright">
                    Ordered: {current.product_name}
                  </p>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 sm:mt-8 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous review"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-darker/70 text-cream hover:border-gold-bright transition"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <span className="sm:hidden rounded-full border border-gold/30 bg-darker/70 px-4 py-2 text-xs font-semibold text-oat tabular-nums">
              {active + 1} / {reviews.length}
            </span>

            <div className="hidden sm:flex items-center gap-1">
              {reviews.map((rev, i) => (
                <button
                  key={rev.id}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`Show review ${i + 1}`}
                  aria-current={i === active}
                  className="inline-flex h-11 min-w-[44px] items-center justify-center px-1"
                >
                  <span
                    className={`block h-2.5 rounded-full transition-all ${
                      i === active
                        ? "w-7 bg-gold-bright"
                        : "w-2.5 bg-oat/35 hover:bg-oat/60"
                    }`}
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next review"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-darker/70 text-cream hover:border-gold-bright transition"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-5 text-center">
          <Link
            href="/reviews"
            className="inline-flex min-h-[44px] items-center justify-center px-4 text-sm font-semibold text-gold-bright hover:underline"
          >
            Read all reviews or share yours →
          </Link>
        </div>
      </div>
    </section>
  );
}
