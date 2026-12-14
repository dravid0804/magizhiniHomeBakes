import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  FolderTree,
  Package,
  Plus,
  ShoppingBag,
  Star,
} from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getAdminOrders,
  getAllReviews,
  getCategories,
  getProducts,
} from "@/lib/db";
import { formatINR } from "@/lib/utils";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    redirect("/admin/login");
  }

  const [products, categories, orders, reviews] = await Promise.all([
    getProducts({
      includeUnavailable: true,
      includeUnpublished: true,
      includeArchived: false,
    }),
    getCategories({ includeHidden: true }),
    getAdminOrders(),
    getAllReviews(),
  ]);

  const newOrders = orders.filter((o) => o.status === "new").length;
  const pendingReviews = reviews.filter((r) => r.status === "pending").length;
  const recentOrders = orders.slice(0, 5);

  const cards = [
    {
      label: "Total Products",
      value: products.length,
      sub: `${products.filter((p) => p.is_published !== false).length} published`,
      href: "/admin/products",
      icon: Package,
    },
    {
      label: "Categories & Filters",
      value: categories.length,
      sub: `${categories.filter((c) => c.is_visible !== false).length} visible`,
      href: "/admin/categories",
      icon: FolderTree,
    },
    {
      label: "New Order Requests",
      value: newOrders,
      sub: `${orders.length} total orders`,
      href: "/admin/orders",
      icon: ShoppingBag,
    },
    {
      label: "Pending Reviews",
      value: pendingReviews,
      sub: `${reviews.length} total reviews`,
      href: "/admin/reviews",
      icon: Star,
    },
  ];

  return (
    <AdminShell adminEmail={session.email} authMode={session.mode}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream">
              Kitchen Dashboard
            </h1>
            <p className="text-sm text-oat">
              Manage desserts, categories, orders, reviews, and storefront settings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/products?new=1"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-gradient-to-r from-gold to-gold-bright px-5 py-2 text-xs sm:text-sm font-bold text-ink shadow-lg"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Dessert</span>
            </Link>
            <Link
              href="/admin/categories"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gold/40 bg-darker px-4 py-2 text-xs sm:text-sm font-semibold text-cream hover:border-gold-bright"
            >
              <FolderTree className="h-4 w-4 text-gold-bright" aria-hidden="true" />
              <span>Manage Filters</span>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                href={card.href}
                className="stitched-panel p-5 hover:border-gold-bright transition group"
              >
                <div className="flex items-center justify-between mb-2">
                  <Icon className="h-6 w-6 text-gold-bright" aria-hidden="true" />
                  <ArrowRight className="h-4 w-4 text-oat group-hover:text-gold-bright transition" aria-hidden="true" />
                </div>
                <p className="font-serif text-3xl sm:text-4xl font-bold text-cream">
                  {card.value}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-cream mt-1">
                  {card.label}
                </p>
                <p className="text-xs text-oat">{card.sub}</p>
              </Link>
            );
          })}
        </div>

        {/* Recent Orders */}
        <div className="stitched-panel p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-cream">
              Recent Order Requests
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs sm:text-sm font-semibold text-gold-bright hover:underline"
            >
              View all orders →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-sm text-oat py-4">
              No order requests yet. New customer orders will appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((ord) => (
                <Link
                  key={ord.id}
                  href="/admin/orders"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-darker/70 p-4 hover:border-gold-bright transition"
                >
                  <div>
                    <p className="font-serif text-lg font-bold text-gold-bright">
                      {ord.order_code} — {ord.customer_name}
                    </p>
                    <p className="text-xs text-oat">
                      +91 {ord.phone} • {ord.preferred_date} ({ord.preferred_slot})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full border border-gold/30 bg-surface px-3 py-1 text-xs font-bold uppercase text-cream">
                      {ord.status}
                    </span>
                    <span className="font-serif text-xl font-bold text-cream">
                      {formatINR(ord.total)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
