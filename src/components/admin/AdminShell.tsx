"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Star,
  X,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories & Filters", icon: FolderTree },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/settings", label: "Site Settings", icon: Settings },
];

export function AdminShell({
  children,
  adminEmail,
  authMode,
}: {
  children: React.ReactNode;
  adminEmail: string | null;
  authMode: "supabase" | "demo";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      setDrawerOpen(false);
      showToast("Signed out safely");
      router.replace("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4 sm:p-5">
      <div className="space-y-6">
        <div className="flex items-center gap-3 border-b border-gold/25 pb-4">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-gold-bright bg-cream">
            <Image
              src={BRAND.logoPath}
              alt={BRAND.name}
              fill
              sizes="44px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="font-script text-lg text-cream leading-tight">
              {BRAND.shortName} CMS
            </p>
            <p className="text-xs text-gold-bright truncate">{adminEmail}</p>
          </div>
        </div>

        {authMode === "demo" && (
          <div className="rounded-xl border border-gold/40 bg-cocoa/70 p-2.5 text-[11px] text-oat">
            Local Preview Mode (Supabase env vars not active)
          </div>
        )}

        <nav aria-label="Admin navigation" className="space-y-1.5">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
                  active
                    ? "bg-cream text-ink shadow-md"
                    : "text-oat hover:bg-surface-hover hover:text-cream"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-ink" : "text-gold-bright"
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-gold/25 pt-4">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[44px] items-center justify-between rounded-xl border border-gold/30 bg-cocoa/50 px-3.5 py-2 text-xs font-semibold text-cream hover:border-gold-bright transition"
        >
          <span>View Public Storefront</span>
          <ExternalLink className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
        </a>
        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          className="flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-rose/45 bg-darker px-3.5 py-2 text-xs font-semibold text-rose hover:bg-rose/15 disabled:opacity-60 transition"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-3 sm:px-6 pt-6 sm:pt-8 pb-16">
      {/* Mobile Admin Top Bar */}
      <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-gold/35 bg-darker/90 p-3 lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin menu"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-surface text-cream"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="font-serif text-lg font-bold text-cream truncate">
              Kitchen Owner CMS
            </p>
            <p className="text-xs text-gold-bright truncate">{adminEmail}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          aria-label="Sign out"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose/40 text-rose disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-2">
          <div className="stitched-panel sticky top-6 overflow-hidden">
            {SidebarContent}
          </div>
        </aside>

        {/* Main Workspace */}
        <section className="lg:col-span-9 xl:col-span-10 min-w-0">
          {children}
        </section>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[var(--z-drawer)] flex lg:hidden">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/70 glass-bar"
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation drawer"
            className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto border-r border-gold-bright/40 bg-darker text-cream shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close admin menu"
              className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-oat hover:text-cream"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}
    </div>
  );
}
