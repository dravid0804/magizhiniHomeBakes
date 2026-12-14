"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function WheatSprig({
  className,
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 28"
      className={cn(
        "h-4 w-10 sm:h-6 sm:w-16 text-gold-bright/85 shrink-0",
        flip && "-scale-x-100",
        className
      )}
      fill="none"
    >
      <path
        d="M4 18C22 18 46 15 74 11"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {[18, 30, 42, 54, 65].map((x, idx) => (
        <g key={x}>
          <ellipse
            cx={x}
            cy={11 - idx * 0.6}
            rx="4.8"
            ry="2.3"
            transform={`rotate(-28 ${x} ${11 - idx * 0.6})`}
            fill="currentColor"
            opacity="0.88"
          />
          <ellipse
            cx={x + 2}
            cy={19 - idx * 0.6}
            rx="4.8"
            ry="2.3"
            transform={`rotate(22 ${x + 2} ${19 - idx * 0.6})`}
            fill="currentColor"
            opacity="0.72"
          />
        </g>
      ))}
    </svg>
  );
}

export function HeartDivider({ className }: { className?: string }) {
  return (
    <div
      className={cn("flex items-center justify-center gap-2.5 sm:gap-3 my-6", className)}
      aria-hidden="true"
    >
      <span className="h-px w-12 sm:w-28 bg-gradient-to-r from-transparent to-gold-bright/60" />
      <WheatSprig className="w-8 h-4 sm:w-12 sm:h-5 hidden min-[360px]:block" />
      <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5 text-rose fill-rose/90">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
      <WheatSprig flip className="w-8 h-4 sm:w-12 sm:h-5 hidden min-[360px]:block" />
      <span className="h-px w-12 sm:w-28 bg-gradient-to-l from-transparent to-gold-bright/60" />
    </div>
  );
}

export function RibbonTitle({
  eyebrow,
  title,
  subtitle,
  as: Heading = "h2",
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  as?: "h1" | "h2" | "h3";
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 sm:gap-3",
        align === "center" ? "items-center text-center" : "items-start text-left",
        className
      )}
    >
      {eyebrow && (
        <div className="flex items-center gap-2 text-xs sm:text-sm font-medium tracking-[0.16em] sm:tracking-[0.2em] uppercase text-gold-bright">
          <WheatSprig className="hidden min-[360px]:block w-8 h-3.5 sm:w-10 sm:h-4" />
          <span>{eyebrow}</span>
          <WheatSprig flip className="hidden min-[360px]:block w-8 h-3.5 sm:w-10 sm:h-4" />
        </div>
      )}

      {/* Cream ribbon banner with dusty-rose folded tails scaled gracefully per viewport */}
      <div className="relative inline-flex items-center justify-center max-w-full px-1 sm:px-6">
        <span
          aria-hidden="true"
          className="block h-5 w-4 sm:h-8 sm:w-8 -mr-2 sm:-mr-3 bg-rose rounded-l-md rotate-[-6deg] shadow-md border border-ink/30 shrink-0"
          style={{ clipPath: "polygon(0 0, 100% 15%, 100% 85%, 0 100%, 28% 50%)" }}
        />
        <Heading
          className={cn(
            "relative z-10 rounded-xl bg-cream px-4 py-2 sm:px-9 sm:py-3 font-serif font-bold text-ink shadow-xl border-2 border-gold",
            "text-[clamp(1.5rem,5vw,2.5rem)] leading-tight tracking-tight text-balance"
          )}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[4px] rounded-[9px] border border-dashed border-ink/25"
          />
          {title}
        </Heading>
        <span
          aria-hidden="true"
          className="block h-5 w-4 sm:h-8 sm:w-8 -ml-2 sm:-ml-3 bg-rose rounded-r-md rotate-[6deg] shadow-md border border-ink/30 shrink-0"
          style={{ clipPath: "polygon(0 15%, 100% 0, 72% 50%, 100% 100%, 0 85%)" }}
        />
      </div>

      {subtitle && (
        <p className="max-w-2xl text-sm sm:text-base text-oat text-pretty leading-relaxed mt-1">
          {subtitle}
        </p>
      )}
    </div>
  );
}

const PARTICLES = [
  { id: 1, left: "8%", top: "14%", size: 7, kind: "dust", dur: 7.2, delay: 0, mobile: true },
  { id: 2, left: "22%", top: "70%", size: 10, kind: "heart", dur: 8.8, delay: 1.2, mobile: false },
  { id: 3, left: "38%", top: "24%", size: 6, kind: "dust", dur: 6.6, delay: 0.6, mobile: false },
  { id: 4, left: "54%", top: "78%", size: 8, kind: "grain", dur: 9.2, delay: 2.0, mobile: true },
  { id: 5, left: "72%", top: "18%", size: 9, kind: "heart", dur: 7.8, delay: 0.4, mobile: true },
  { id: 6, left: "86%", top: "55%", size: 7, kind: "dust", dur: 8.4, delay: 1.5, mobile: false },
  { id: 7, left: "14%", top: "42%", size: 8, kind: "grain", dur: 9.5, delay: 2.4, mobile: false },
  { id: 8, left: "92%", top: "28%", size: 6, kind: "dust", dur: 7.1, delay: 0.9, mobile: false },
];

export function FlourParticles({ className }: { className?: string }) {
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  if (!tabVisible) return null;

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      {PARTICLES.map((p) => (
        <span
          key={p.id}
          style={{
            left: p.left,
            top: p.top,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
          }}
          className={cn("absolute animate-bakery-particle", !p.mobile && "hidden md:block")}
        >
          {p.kind === "heart" ? (
            <svg
              viewBox="0 0 24 24"
              style={{ width: p.size + 4, height: p.size + 4 }}
              className="fill-rose/50"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          ) : p.kind === "grain" ? (
            <span
              style={{ width: p.size + 3, height: p.size - 1 }}
              className="block rounded-full bg-gold-bright/45 rotate-45"
            />
          ) : (
            <span
              style={{ width: p.size, height: p.size }}
              className="block rounded-full bg-cream/40 blur-[0.5px]"
            />
          )}
        </span>
      ))}
    </div>
  );
}
