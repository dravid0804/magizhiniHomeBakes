"use client";

import React, { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import type { SiteStats } from "@/types";
import { useToast } from "@/components/ui/Toast";

export function AdminSettingsClient({
  initialStats,
}: {
  initialStats?: SiteStats;
}) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(!initialStats);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<SiteStats>(
    initialStats ?? {
      happy_customers: 450,
      orders_delivered: 1280,
      flavours_created: 24,
      years_baking: 5,
      awards_note: "",
      contact_note: "",
      hide_empty_categories: false,
    }
  );

  useEffect(() => {
    if (initialStats) return;
    let cancelled = false;
    fetch("/api/admin/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { stats?: SiteStats } | null) => {
        if (!cancelled && d?.stats) setStats(d.stats);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialStats]);

  const saveStats = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/stats", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stats),
      });
      if (res.ok) {
        showToast("Site achievements & storefront settings saved!");
      } else {
        showToast("Failed to save settings.", "error");
      }
    } catch {
      showToast("Network error while saving settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-72 animate-pulse rounded-2xl bg-surface/60" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream">
          Site & Catalog Settings
        </h1>
        <p className="text-sm text-oat">
          Control homepage achievement numbers and public catalog filter visibility.
        </p>
      </div>

      <form
        onSubmit={saveStats}
        className="stitched-panel max-w-2xl p-5 sm:p-8 space-y-5"
      >
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-gold-bright" aria-hidden="true" />
          <h2 className="font-serif text-2xl font-bold text-cream">
            Achievements & Counters
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="st-customers" className="block text-xs text-oat mb-1">
              Happy Customers
            </label>
            <input
              id="st-customers"
              type="number"
              value={stats.happy_customers}
              onChange={(e) =>
                setStats({ ...stats, happy_customers: Number(e.target.value) })
              }
              className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base sm:text-sm text-cream"
            />
          </div>
          <div>
            <label htmlFor="st-orders" className="block text-xs text-oat mb-1">
              Orders Delivered
            </label>
            <input
              id="st-orders"
              type="number"
              value={stats.orders_delivered}
              onChange={(e) =>
                setStats({
                  ...stats,
                  orders_delivered: Number(e.target.value),
                })
              }
              className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base sm:text-sm text-cream"
            />
          </div>
          <div>
            <label htmlFor="st-flavours" className="block text-xs text-oat mb-1">
              Flavours Created
            </label>
            <input
              id="st-flavours"
              type="number"
              value={stats.flavours_created}
              onChange={(e) =>
                setStats({
                  ...stats,
                  flavours_created: Number(e.target.value),
                })
              }
              className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base sm:text-sm text-cream"
            />
          </div>
          <div>
            <label htmlFor="st-years" className="block text-xs text-oat mb-1">
              Years of Baking
            </label>
            <input
              id="st-years"
              type="number"
              value={stats.years_baking}
              onChange={(e) =>
                setStats({ ...stats, years_baking: Number(e.target.value) })
              }
              className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base sm:text-sm text-cream"
            />
          </div>
        </div>

        <div>
          <label htmlFor="st-awards" className="block text-xs text-oat mb-1">
            Awards & Recognitions Strip
          </label>
          <input
            id="st-awards"
            type="text"
            value={stats.awards_note || ""}
            onChange={(e) =>
              setStats({ ...stats, awards_note: e.target.value })
            }
            className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base sm:text-sm text-cream"
          />
        </div>

        <div className="rounded-2xl border border-gold/25 bg-darker/70 p-4">
          <label className="flex min-h-[44px] items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(stats.hide_empty_categories)}
              onChange={(e) =>
                setStats({ ...stats, hide_empty_categories: e.target.checked })
              }
              className="h-5 w-5 accent-gold-bright"
            />
            <div>
              <span className="block text-sm font-semibold text-cream">
                Hide empty categories on public Products page
              </span>
              <span className="block text-xs text-oat">
                When enabled, categories with 0 published desserts are automatically hidden from customers.
              </span>
            </div>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[48px] w-full sm:w-auto rounded-full bg-gradient-to-r from-gold to-gold-bright px-7 py-3 text-sm font-bold text-ink shadow-lg disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
