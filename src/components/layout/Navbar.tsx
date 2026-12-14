"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  MessageCircle,
  Phone,
  ShoppingBasket,
  Sparkles,
  X,
} from "lucide-react";
import { BRAND, buildWhatsAppUrl } from "@/config/brand";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { cn } from "@/lib/utils";
import { InstagramIcon, WheatSprig } from "@/components/ui/Ornaments";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "Our Story" },
  { href: "/products", label: "Products" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
];

const TABLET_LINKS = NAV_LINKS.slice(0, 4);

export function Navbar() {
  const pathname = usePathname();
  const { totalItems, toggleDrawer } = useCart();
  const { mobileMenuOpen, setMobileMenuOpen } = useUI();
  const [scrolled, setScrolled] = useState(false);
  const [mobileHidden, setMobileHidden] = useState(false);
  const lastScrollY = useRef(0);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 28);

      // Mobile-only hide-on-scroll-down / show-on-scroll-up without flicker
      if (window.innerWidth < 768) {
        const delta = y - lastScrollY.current;
        if (y > 90 && delta > 10) {
          setMobileHidden(true);
        } else if (delta < -8 || y <= 60) {
          setMobileHidden(false);
        }
      } else {
        setMobileHidden(false);
      }
      lastScrollY.current = y;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll, manage focus trap & Escape when mobile overlay is open
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        return;
      }
      if (e.key === "Tab" && menuContainerRef.current) {
        const focusables = menuContainerRef.current.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])"
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previousFocus?.focus?.();
    };
  }, [mobileMenuOpen, setMobileMenuOpen]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
        className={cn(
          "fixed inset-x-0 top-0 z-[var(--z-navbar)] flex justify-center px-3 md:px-5 lg:px-6 lg:pt-4 pointer-events-none transition-transform duration-300",
          mobileHidden && !mobileMenuOpen ? "-translate-y-full md:translate-y-0" : "translate-y-0"
        )}
      >
        <nav
          aria-label="Primary"
          className={cn(
            "pointer-events-auto flex items-center justify-between gap-2 md:gap-3 lg:gap-4 border border-gold-bright/35 transition-all duration-300 glass-bar",
            "w-full rounded-[20px] md:rounded-full",
            scrolled
              ? "lg:max-w-5xl bg-darker/92 px-3 py-1.5 shadow-2xl"
              : "lg:max-w-6xl bg-darker/78 px-3.5 py-2 md:px-4 shadow-xl"
          )}
        >
          {/* Logo left */}
          <Link
            href="/"
            className="group flex items-center gap-2 rounded-full pr-1 md:pr-2 min-h-[44px] transition"
          >
            <motion.div
              whileHover={{ rotate: [0, -8, 8, -4, 0], scale: 1.06 }}
              transition={{ duration: 0.6 }}
              className={cn(
                "relative overflow-hidden rounded-full border-2 border-gold-bright/70 bg-cream shadow-md transition-all shrink-0",
                scrolled
                  ? "h-10 w-10"
                  : "h-10 w-10 md:h-11 md:w-11 lg:h-12 lg:w-12"
              )}
            >
              <Image
                src={BRAND.logoPath}
                alt={`${BRAND.name} logo`}
                fill
                sizes="48px"
                className="object-cover"
                priority
              />
            </motion.div>
            <div className="flex flex-col leading-none">
              <span className="font-script text-base sm:text-lg text-cream tracking-wide">
                {BRAND.shortName}
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-gold-bright">
                Home Bakes
              </span>
            </div>
          </Link>

          {/* Tablet Links (768–1023px): compact 4 primary links */}
          <ul className="hidden md:flex lg:hidden items-center gap-0.5 rounded-full bg-cocoa/60 p-1 border border-gold/20">
            {TABLET_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "inline-flex items-center min-h-[44px] rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors",
                      active
                        ? "bg-cream text-ink shadow"
                        : "text-cream/90 hover:text-gold-bright"
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Desktop Center Links (>=1024px, UNCHANGED design) */}
          <ul className="hidden lg:flex items-center gap-1 rounded-full bg-cocoa/55 p-1 border border-gold/20">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href} className="relative">
                  <Link
                    href={link.href}
                    className={cn(
                      "relative z-10 inline-flex min-h-[44px] xl:min-h-[36px] items-center rounded-full px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap",
                      active
                        ? "text-ink font-semibold"
                        : "text-cream/90 hover:text-gold-bright"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-pill-indicator"
                        transition={{ type: "spring", stiffness: 360, damping: 30 }}
                        className="absolute inset-0 -z-10 rounded-full bg-cream shadow-md"
                      />
                    )}
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Right Actions: Basket + Order Now (md+/lg+) + Menu toggle (<lg) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDrawer}
              aria-label={`Open order basket (${totalItems} items)`}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold-bright/45 bg-surface/80 text-cream hover:bg-surface-hover hover:border-gold-bright transition active:scale-95"
            >
              <ShoppingBasket className="h-5 w-5 text-gold-bright" aria-hidden="true" />
              {totalItems > 0 && (
                <motion.span
                  key={totalItems}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose px-1 text-[11px] font-bold text-ink shadow"
                >
                  {totalItems}
                </motion.span>
              )}
            </button>

            <Link
              href="/order"
              className="hidden md:inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-gradient-to-r from-gold to-gold-bright px-4 py-2 text-xs lg:text-sm font-bold text-ink shadow-lg hover:brightness-110 transition active:scale-95 whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Order Now</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-overlay"
              className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-full border border-gold-bright/40 bg-surface/80 text-cream hover:bg-surface-hover transition active:scale-95"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile & Tablet Full-Screen Overlay Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-overlay"
            ref={menuContainerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileMenuOpen(false);
            }}
            style={{
              paddingTop: "max(1rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
            }}
            className="fixed inset-0 z-[var(--z-modal)] flex h-[100dvh] flex-col justify-between overflow-y-auto overscroll-contain bg-darker/98 px-4 text-cream glass-bar"
          >
            {/* Cream dotted border inside full-screen menu */}
            <div className="stitched-panel flex min-h-full flex-col justify-between p-5 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 min-h-[44px]"
                >
                  <div className="relative h-11 w-11 overflow-hidden rounded-full border-2 border-gold-bright bg-cream shrink-0">
                    <Image
                      src={BRAND.logoPath}
                      alt={BRAND.name}
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  </div>
                  <span className="font-script text-xl text-cream">
                    {BRAND.name}
                  </span>
                </Link>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold-bright/50 bg-surface text-cream hover:bg-surface-hover transition active:scale-95"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Mobile menu" className="my-6">
                <ul className="flex flex-col items-center gap-2">
                  {[
                    ...NAV_LINKS,
                    { href: "/order", label: "Order Now" },
                    { href: "/admin", label: "Owner Admin" },
                  ].map((link, idx) => (
                    <motion.li
                      key={link.href}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.04 * idx + 0.04 }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "group inline-flex min-h-[46px] items-center gap-2.5 rounded-full px-4 py-1.5 font-serif text-2xl sm:text-3xl font-bold transition",
                          isActive(link.href)
                            ? "text-gold-bright"
                            : "text-cream hover:text-gold-bright"
                        )}
                      >
                        <WheatSprig className="w-7 h-3.5 opacity-70" />
                        <span>{link.label}</span>
                        <WheatSprig flip className="w-7 h-3.5 opacity-70" />
                      </Link>
                    </motion.li>
                  ))}
                </ul>
              </nav>

              <div className="space-y-4 border-t border-gold/25 pt-4 text-center">
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {BRAND.phones.map((p) => (
                    <a
                      key={p.raw}
                      href={p.telHref}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gold/40 bg-darker/80 px-4 py-2 text-xs font-semibold text-cream"
                    >
                      <Phone className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
                      <span>{p.display}</span>
                    </a>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <a
                    href={buildWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-leaf-badge px-5 py-2 text-xs font-bold text-cream"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={BRAND.instagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-rose/60 bg-darker/80 px-4 py-2 text-xs font-semibold text-cream"
                  >
                    <InstagramIcon className="h-4 w-4 text-rose" />
                    <span>@{BRAND.instagram.handle}</span>
                  </a>
                </div>

                <p className="text-xs text-oat">{BRAND.fssai.badgeText}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
