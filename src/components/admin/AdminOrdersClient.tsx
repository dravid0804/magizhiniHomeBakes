"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import type { Order, OrderStatus } from "@/types";
import { buildCustomerWhatsAppUrl } from "@/config/brand";
import { cn, formatINR } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

const ORDER_STATUSES: OrderStatus[] = [
  "new",
  "contacted",
  "confirmed",
  "delivered",
  "cancelled",
];

export function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders?: Order[];
}) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(!initialOrders);
  const [orders, setOrders] = useState<Order[]>(initialOrders ?? []);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(
    initialOrders?.[0] ?? null
  );
  const [orderStatusEdit, setOrderStatusEdit] = useState<OrderStatus>(
    initialOrders?.[0]?.status ?? "new"
  );
  const [orderAdminNotes, setOrderAdminNotes] = useState(
    initialOrders?.[0]?.admin_notes ?? ""
  );
  const [saving, setSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders");
      if (res.ok) {
        const d = (await res.json()) as { orders: Order[] };
        setOrders(d.orders || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrders) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/orders");
        if (res.ok && !cancelled) {
          const d = (await res.json()) as { orders: Order[] };
          setOrders(d.orders || []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialOrders]);

  const saveOrderChanges = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedOrder.id,
          status: orderStatusEdit,
          admin_notes: orderAdminNotes,
        }),
      });
      if (res.ok) {
        const { order } = (await res.json()) as { order: Order };
        setSelectedOrder(order);
        await loadOrders();
        showToast(`Order ${order.order_code} updated to ${order.status}`);
      } else {
        showToast("Could not update order.", "error");
      }
    } catch {
      showToast("Network error while updating order.", "error");
    } finally {
      setSaving(false);
    }
  };

  const filtered =
    statusFilter === "all"
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream">
            Order Requests ({orders.length})
          </h1>
          <p className="text-sm text-oat">
            Call or WhatsApp customers directly to confirm baking times and delivery.
          </p>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {["all", ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "min-h-[40px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase transition",
                statusFilter === st
                  ? "bg-cream text-ink"
                  : "border border-gold/30 bg-darker text-oat hover:text-cream"
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-2xl bg-surface/60" />
            ))}
          </div>
          <div className="lg:col-span-5 h-64 animate-pulse rounded-2xl bg-surface/60" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            {filtered.length === 0 ? (
              <div className="stitched-panel p-8 text-center text-oat">
                No order requests match this filter.
              </div>
            ) : (
              filtered.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => {
                    setSelectedOrder(ord);
                    setOrderStatusEdit(ord.status);
                    setOrderAdminNotes(ord.admin_notes || "");
                  }}
                  className={cn(
                    "w-full text-left rounded-2xl border p-4 transition min-h-[44px]",
                    selectedOrder?.id === ord.id
                      ? "border-gold-bright bg-surface"
                      : "border-gold/30 bg-darker/70 hover:border-gold-bright/60"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-serif text-xl font-bold text-gold-bright">
                      {ord.order_code}
                    </span>
                    <span className="rounded-full bg-surface-hover px-3 py-0.5 text-xs font-bold uppercase text-cream border border-gold/30">
                      {ord.status}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-cream">
                    {ord.customer_name} • +91 {ord.phone}
                  </p>
                  <p className="text-xs text-oat mt-0.5">
                    {ord.preferred_date} ({ord.preferred_slot}) • {ord.items.length} item(s) •{" "}
                    <strong className="text-cream">{formatINR(ord.total)}</strong>
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-5">
            {selectedOrder ? (
              <div className="stitched-panel p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-serif text-2xl font-bold text-cream">
                      {selectedOrder.order_code}
                    </h2>
                    <p className="text-xs text-oat wrap-anywhere">
                      {selectedOrder.customer_name} • {selectedOrder.email}
                    </p>
                  </div>
                  <span className="font-serif text-2xl font-bold text-gold-bright shrink-0">
                    {formatINR(selectedOrder.total)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={`tel:+91${selectedOrder.phone}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-cream px-4 py-2 text-xs font-bold text-ink"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    Call +91 {selectedOrder.phone}
                  </a>
                  <a
                    href={buildCustomerWhatsAppUrl(
                      selectedOrder.phone,
                      `Hi ${selectedOrder.customer_name}, regarding your Magizhini Home Bakes order ${selectedOrder.order_code}...`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-leaf-badge px-4 py-2 text-xs font-bold text-cream"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    WhatsApp
                  </a>
                </div>

                <div className="rounded-xl bg-darker/75 p-3 text-xs text-oat space-y-1">
                  <p>
                    <strong className="text-cream">Fulfillment:</strong>{" "}
                    {selectedOrder.delivery_type} ({selectedOrder.preferred_date} •{" "}
                    {selectedOrder.preferred_slot})
                  </p>
                  <p className="wrap-anywhere">
                    <strong className="text-cream">Address:</strong>{" "}
                    {selectedOrder.address.line1}, {selectedOrder.address.city} –{" "}
                    {selectedOrder.address.pinCode}
                  </p>
                  {selectedOrder.notes && (
                    <p>
                      <strong className="text-rose">Customer Notes:</strong>{" "}
                      {selectedOrder.notes}
                    </p>
                  )}
                </div>

                <ul className="space-y-1.5 text-xs border-t border-gold/20 pt-3">
                  {selectedOrder.items.map((it, idx) => (
                    <li key={idx} className="flex justify-between gap-2">
                      <span>
                        {it.name} ({it.variantLabel}) × {it.quantity}
                      </span>
                      <span className="font-semibold text-gold-bright">
                        {formatINR(it.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-3 border-t border-gold/20 pt-3">
                  <div>
                    <label
                      htmlFor="ord-status-select"
                      className="block text-xs font-semibold text-oat mb-1"
                    >
                      Order Status
                    </label>
                    <select
                      id="ord-status-select"
                      value={orderStatusEdit}
                      onChange={(e) =>
                        setOrderStatusEdit(e.target.value as OrderStatus)
                      }
                      className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base sm:text-sm text-cream"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="ord-admin-notes"
                      className="block text-xs font-semibold text-oat mb-1"
                    >
                      Private Kitchen Notes
                    </label>
                    <textarea
                      id="ord-admin-notes"
                      rows={2}
                      value={orderAdminNotes}
                      onChange={(e) => setOrderAdminNotes(e.target.value)}
                      placeholder="Confirmed delivery fee, baking batch notes..."
                      className="w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base sm:text-sm text-cream"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={saveOrderChanges}
                    className="min-h-[46px] w-full rounded-full bg-gold-bright py-2.5 text-xs font-bold text-ink hover:brightness-110 disabled:opacity-60 transition"
                  >
                    {saving ? "Saving..." : "Save Order Status & Notes"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="stitched-panel p-8 text-center text-sm text-oat">
                Select an order to inspect details and update status.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
