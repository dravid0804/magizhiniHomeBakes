"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  ExternalLink,
  LogOut,
  MessageCircle,
  Package,
  Phone,
  Plus,
  Settings,
  ShoppingBag,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type {
  Category,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  Review,
  SiteStats,
} from "@/types";
import { buildCustomerWhatsAppUrl } from "@/config/brand";
import { cn, formatINR, slugify } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import { RibbonTitle } from "@/components/ui/Ornaments";

type AdminTab = "dashboard" | "products" | "orders" | "reviews" | "settings";

const ORDER_STATUSES: OrderStatus[] = [
  "new",
  "contacted",
  "confirmed",
  "delivered",
  "cancelled",
];

const ALL_TAGS = [
  "Eggless",
  "Sugar-free",
  "Vegan",
  "Millet-based",
  "Bestseller",
  "New",
];

interface EditableImage {
  id?: string;
  url: string;
  alt: string;
  sort_order: number;
}

interface ProductFormState {
  id?: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price: number;
  variants: ProductVariant[];
  category_id: string;
  tags: string[];
  ingredients: string;
  allergens: string;
  shelf_life: string;
  serving_size: string;
  how_its_made: string;
  customisation_notes: string;
  is_featured: boolean;
  is_available: boolean;
  images: EditableImage[];
}

async function compressImageBeforeUpload(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 450 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/webp", 0.86)
    );
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), {
      type: "image/webp",
    });
  } catch {
    return file;
  }
}

export function AdminPanelClient() {
  const { showToast } = useToast();
  const [loadingSession, setLoadingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"supabase" | "demo">("demo");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<SiteStats>({
    happy_customers: 450,
    orders_delivered: 1280,
    flavours_created: 24,
    years_baking: 5,
    awards_note: "",
    contact_note: "",
  });

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderStatusEdit, setOrderStatusEdit] = useState<OrderStatus>("new");
  const [orderAdminNotes, setOrderAdminNotes] = useState("");

  const [editingProduct, setEditingProduct] = useState<ProductFormState | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const [newRevName, setNewRevName] = useState("");
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevComment, setNewRevComment] = useState("");

  const loadAllAdminData = useCallback(async () => {
    try {
      const [prodRes, ordRes, revRes, statRes] = await Promise.all([
        fetch("/api/admin/products"),
        fetch("/api/admin/orders"),
        fetch("/api/admin/reviews"),
        fetch("/api/admin/stats"),
      ]);

      if (prodRes.ok) {
        const d = (await prodRes.json()) as {
          products: Product[];
          categories: Category[];
        };
        setProducts(d.products || []);
        setCategories(d.categories || []);
      }
      if (ordRes.ok) {
        const d = (await ordRes.json()) as { orders: Order[] };
        setOrders(d.orders || []);
      }
      if (revRes.ok) {
        const d = (await revRes.json()) as { reviews: Review[] };
        setReviews(d.reviews || []);
      }
      if (statRes.ok) {
        const d = (await statRes.json()) as { stats: SiteStats };
        if (d.stats) setStats(d.stats);
      }
    } catch {
      showToast("Could not refresh admin data.", "error");
    }
  }, [showToast]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/session");
        const data = (await res.json()) as {
          authenticated: boolean;
          email: string | null;
          mode: "supabase" | "demo";
        };
        setAuthenticated(data.authenticated);
        setAdminEmail(data.email);
        setAuthMode(data.mode);
        if (data.authenticated) {
          await loadAllAdminData();
        }
      } finally {
        setLoadingSession(false);
      }
    })();
  }, [loadAllAdminData]);

  useEffect(() => {
    if (!editingProduct) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditingProduct(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [editingProduct]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        email?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setLoginError(data.error || "Invalid credentials.");
        return;
      }
      setAuthenticated(true);
      setAdminEmail(data.email || loginEmail);
      await loadAllAdminData();
      showToast("Welcome back to Magizhini Kitchen Admin!");
    } catch {
      setLoginError("Network error while logging in.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setAdminEmail(null);
  };

  const openNewProductEditor = () => {
    setEditingProduct({
      name: "",
      slug: "",
      short_description: "",
      description: "",
      price: 280,
      variants: [{ label: "250g Pack", price: 280, weight: "250g" }],
      category_id: categories[0]?.id || "",
      tags: ["Eggless", "Millet-based"],
      ingredients: "",
      allergens: "Prepared in a kitchen handling dairy and tree nuts.",
      shelf_life: "7 days at room temperature in airtight box.",
      serving_size: "250g pack",
      how_its_made: "",
      customisation_notes: "",
      is_featured: false,
      is_available: true,
      images: [],
    });
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct({
      id: p.id,
      name: p.name,
      slug: p.slug,
      short_description: p.short_description,
      description: p.description,
      price: p.price,
      variants: p.variants?.length
        ? p.variants
        : [{ label: "Standard", price: p.price }],
      category_id: p.category_id,
      tags: p.tags || [],
      ingredients: p.ingredients,
      allergens: p.allergens,
      shelf_life: p.shelf_life,
      serving_size: p.serving_size,
      how_its_made: p.how_its_made || "",
      customisation_notes: p.customisation_notes || "",
      is_featured: p.is_featured,
      is_available: p.is_available,
      images: (p.images || []).map((img, i) => ({
        id: img.id,
        url: img.url,
        alt: img.alt,
        sort_order: i,
      })),
    });
  };

  const handleImageFiles = async (files: FileList | File[]) => {
    if (!editingProduct) return;
    setUploadingImage(true);
    try {
      const uploaded: EditableImage[] = [];
      for (const rawFile of Array.from(files)) {
        const file = await compressImageBeforeUpload(rawFile);
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) {
          showToast(json.error || `Failed to upload ${file.name}`, "error");
          continue;
        }
        uploaded.push({
          url: json.url,
          alt: editingProduct.name || file.name,
          sort_order: editingProduct.images.length + uploaded.length,
        });
      }
      if (uploaded.length > 0) {
        setEditingProduct((prev) =>
          prev
            ? {
                ...prev,
                images: [...prev.images, ...uploaded].map((im, i) => ({
                  ...im,
                  sort_order: i,
                })),
              }
            : null
        );
        showToast(`Uploaded ${uploaded.length} image(s)`);
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    if (!editingProduct) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= editingProduct.images.length) return;
    const arr = [...editingProduct.images];
    const [moved] = arr.splice(idx, 1);
    arr.splice(nextIdx, 0, moved);
    setEditingProduct({
      ...editingProduct,
      images: arr.map((im, i) => ({ ...im, sort_order: i })),
    });
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editingProduct,
          slug: editingProduct.slug || slugify(editingProduct.name),
          price: Number(editingProduct.price),
          variants: editingProduct.variants.map((v) => ({
            ...v,
            price: Number(v.price),
          })),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error || "Could not save product.", "error");
        return;
      }
      setEditingProduct(null);
      await loadAllAdminData();
      showToast("Product saved successfully!");
    } catch {
      showToast("Error saving product.", "error");
    }
  };

  const deleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}" from the catalog?`)) return;
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadAllAdminData();
      showToast(`Deleted "${name}"`);
    } else {
      showToast("Failed to delete product.", "error");
    }
  };

  const saveOrderChanges = async () => {
    if (!selectedOrder) return;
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
      await loadAllAdminData();
      showToast(`Order ${order.order_code} updated to ${order.status}`);
    } else {
      showToast("Could not update order.", "error");
    }
  };

  const updateReview = async (id: string, status: "approved" | "rejected") => {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      await loadAllAdminData();
      showToast(`Review marked as ${status}`);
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
      await loadAllAdminData();
      showToast("Review added & published!");
    }
  };

  const saveStats = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/stats", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stats),
    });
    if (res.ok) {
      showToast("Site achievements & settings updated!");
    } else {
      showToast("Failed to update settings.", "error");
    }
  };

  if (loadingSession) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-32 pb-20 text-center text-oat">
        Checking owner session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-4 pt-24 sm:pt-28 pb-20">
        <div className="stitched-panel p-6 sm:p-8 space-y-5">
          <div className="text-center">
            <p className="font-script text-2xl text-gold-bright">Owner Portal</p>
            <h1 className="font-serif text-3xl font-bold text-cream">
              Kitchen Admin Login
            </h1>
          </div>

          {authMode === "demo" && (
            <div className="rounded-2xl border border-gold/40 bg-darker/80 p-3.5 text-xs text-oat space-y-1 wrap-anywhere">
              <p className="font-semibold text-gold-bright">
                Local Preview Auth Active
              </p>
              <p>
                Connect Supabase in <code className="text-cream">.env.local</code> for production Supabase Auth. For local preview, use:
              </p>
              <p className="text-cream">
                Email: <code>owner@magizhinibakes.com</code>
                <br />
                Password: <code>magizhini-admin-demo</code>
              </p>
            </div>
          )}

          {loginError && (
            <div
              role="alert"
              className="rounded-xl border border-rose bg-rose/15 p-3 text-xs text-cream"
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-cream mb-1"
              >
                Owner Email
              </label>
              <input
                id="admin-email"
                type="email"
                inputMode="email"
                autoComplete="username"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-cream mb-1"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-gold to-gold-bright py-3 text-sm font-bold text-ink shadow-lg hover:brightness-110 transition"
            >
              {loggingIn ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const newOrdersCount = orders.filter((o) => o.status === "new").length;
  const pendingReviewsCount = reviews.filter((r) => r.status === "pending").length;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:pt-28 pb-20 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <RibbonTitle
            as="h1"
            eyebrow={`Signed in as ${adminEmail}`}
            title="Kitchen Owner Panel"
            align="left"
          />
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-full border border-gold/40 bg-darker px-4 py-2 text-xs font-semibold text-cream hover:border-rose hover:text-rose transition"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Horizontally scrollable tab bar on mobile */}
      <div className="flex gap-2 overflow-x-auto border-b border-gold/25 pb-3 touch-pan-y">
        {[
          { id: "dashboard", label: "Dashboard" },
          { id: "orders", label: `Orders (${orders.length})` },
          { id: "products", label: `Products (${products.length})` },
          { id: "reviews", label: `Reviews (${reviews.length})` },
          { id: "settings", label: "Site Settings" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as AdminTab)}
            className={cn(
              "min-h-[44px] shrink-0 rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition",
              activeTab === tab.id
                ? "bg-cream text-ink shadow"
                : "border border-gold/30 bg-darker/75 text-oat hover:text-cream"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* DASHBOARD TAB */}
      {activeTab === "dashboard" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className="stitched-panel p-6 text-left hover:border-gold-bright transition"
          >
            <ShoppingBag className="h-7 w-7 text-gold-bright mb-2" aria-hidden="true" />
            <p className="text-xs uppercase tracking-wider text-oat">
              New Order Requests
            </p>
            <p className="font-serif text-4xl font-bold text-cream mt-1">
              {newOrdersCount}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className="stitched-panel p-6 text-left hover:border-gold-bright transition"
          >
            <Package className="h-7 w-7 text-gold-bright mb-2" aria-hidden="true" />
            <p className="text-xs uppercase tracking-wider text-oat">
              Total Products
            </p>
            <p className="font-serif text-4xl font-bold text-cream mt-1">
              {products.length}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className="stitched-panel p-6 text-left hover:border-gold-bright transition"
          >
            <Star className="h-7 w-7 text-rose mb-2" aria-hidden="true" />
            <p className="text-xs uppercase tracking-wider text-oat">
              Pending Reviews
            </p>
            <p className="font-serif text-4xl font-bold text-cream mt-1">
              {pendingReviewsCount}
            </p>
          </button>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === "orders" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            {orders.length === 0 ? (
              <div className="stitched-panel p-8 text-center text-oat">
                No order requests yet. Submitted customer orders will appear here immediately.
              </div>
            ) : (
              orders.map((ord) => (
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
                    {ord.preferred_date} ({ord.preferred_slot}) •{" "}
                    {ord.items.length} item(s) •{" "}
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
                      className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base lg:text-sm text-cream"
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
                      className="w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base lg:text-sm text-cream"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={saveOrderChanges}
                    className="min-h-[46px] w-full rounded-full bg-gold-bright py-2.5 text-xs font-bold text-ink hover:brightness-110 transition"
                  >
                    Save Order Status & Notes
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

      {/* PRODUCTS TAB */}
      {activeTab === "products" && (
        <div className="space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="font-serif text-2xl font-bold text-cream">
              Manage Bakes & Photos
            </h2>
            <button
              type="button"
              onClick={openNewProductEditor}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright px-5 py-2.5 text-xs sm:text-sm font-bold text-ink shadow-lg"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add New Product</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="flex gap-3.5 rounded-2xl border border-gold/30 bg-surface/65 p-4"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gold/30 bg-darker">
                  <Image
                    src={
                      p.images?.[0]?.url ||
                      "/images/products/ragi-chocolate-jaggery-cake.webp"
                    }
                    alt={p.name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-serif text-lg font-bold text-cream truncate">
                    {p.name}
                  </p>
                  <p className="text-xs text-gold-bright">
                    {formatINR(p.price)} • {p.category?.name || "Uncategorized"}
                  </p>
                  <p className="text-xs text-oat mt-0.5">
                    {p.is_available ? "Available" : "Hidden"}{" "}
                    {p.is_featured ? "• Featured" : ""}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-gold/40 px-4 py-1 text-xs font-semibold text-cream hover:border-gold-bright"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProduct(p.id, p.name)}
                      aria-label={`Delete ${p.name}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-rose/40 text-rose hover:bg-rose/15"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <a
                      href={`/products/${p.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${p.name}`}
                      className="ml-auto inline-flex h-11 w-11 items-center justify-center text-oat hover:text-gold-bright"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REVIEWS TAB */}
      {activeTab === "reviews" && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-cream">
              Moderate Customer Reviews
            </h2>
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-gold/30 bg-surface/65 p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-cream">{rev.name}</p>
                    <p className="text-xs text-gold-bright">
                      {rev.rating} ★ • Status: {rev.status.toUpperCase()}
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
            ))}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={addOwnerReview}
              className="stitched-panel p-5 sm:p-6 space-y-4"
            >
              <h3 className="font-serif text-2xl font-bold text-cream">
                Add Verified Customer Quote
              </h3>
              <input
                type="text"
                required
                placeholder="Customer Name"
                value={newRevName}
                onChange={(e) => setNewRevName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3.5 py-2 text-base lg:text-sm text-cream"
              />
              <select
                value={newRevRating}
                onChange={(e) => setNewRevRating(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3.5 py-2 text-base lg:text-sm text-cream"
              >
                {[5, 4, 3].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                required
                placeholder="Customer feedback..."
                value={newRevComment}
                onChange={(e) => setNewRevComment(e.target.value)}
                className="w-full rounded-xl border border-gold/40 bg-darker px-3.5 py-2 text-base lg:text-sm text-cream"
              />
              <button
                type="submit"
                className="min-h-[46px] w-full rounded-full bg-gold-bright py-2.5 text-sm font-bold text-ink"
              >
                Add & Publish Review
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SETTINGS TAB */}
      {activeTab === "settings" && (
        <form
          onSubmit={saveStats}
          className="stitched-panel max-w-2xl p-5 sm:p-8 space-y-5"
        >
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-gold-bright" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-bold text-cream">
              Achievements & Site Counters
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-oat mb-1">
                Happy Customers
              </label>
              <input
                type="number"
                value={stats.happy_customers}
                onChange={(e) =>
                  setStats({ ...stats, happy_customers: Number(e.target.value) })
                }
                className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base lg:text-sm text-cream"
              />
            </div>
            <div>
              <label className="block text-xs text-oat mb-1">
                Orders Delivered
              </label>
              <input
                type="number"
                value={stats.orders_delivered}
                onChange={(e) =>
                  setStats({
                    ...stats,
                    orders_delivered: Number(e.target.value),
                  })
                }
                className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base lg:text-sm text-cream"
              />
            </div>
            <div>
              <label className="block text-xs text-oat mb-1">
                Flavours Created
              </label>
              <input
                type="number"
                value={stats.flavours_created}
                onChange={(e) =>
                  setStats({
                    ...stats,
                    flavours_created: Number(e.target.value),
                  })
                }
                className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base lg:text-sm text-cream"
              />
            </div>
            <div>
              <label className="block text-xs text-oat mb-1">
                Years of Baking
              </label>
              <input
                type="number"
                value={stats.years_baking}
                onChange={(e) =>
                  setStats({ ...stats, years_baking: Number(e.target.value) })
                }
                className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base lg:text-sm text-cream"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-oat mb-1">
              Awards & Recognitions Strip
            </label>
            <input
              type="text"
              value={stats.awards_note || ""}
              onChange={(e) =>
                setStats({ ...stats, awards_note: e.target.value })
              }
              className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-darker px-3 py-2 text-base lg:text-sm text-cream"
            />
          </div>

          <button
            type="submit"
            className="min-h-[48px] w-full sm:w-auto rounded-full bg-gradient-to-r from-gold to-gold-bright px-7 py-3 text-sm font-bold text-ink shadow-lg"
          >
            Save Settings
          </button>
        </form>
      )}

      {/* PRODUCT ADD/EDIT MODAL (Full-screen sheet on phones) */}
      {editingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Product"
          className="fixed inset-0 z-[var(--z-modal)] flex items-end sm:items-center justify-center bg-black/75 sm:p-4 glass-bar"
        >
          <form
            onSubmit={saveProduct}
            className="flex h-[94dvh] sm:h-auto sm:max-h-[90dvh] w-full max-w-3xl flex-col rounded-t-3xl sm:rounded-3xl border border-gold-bright/50 bg-darker text-cream shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gold/25 px-5 py-4 shrink-0">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold">
                {editingProduct.id ? "Edit Product" : "Add New Bake"}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                aria-label="Close modal"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-oat hover:text-cream"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-oat mb-1">Name *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        name: e.target.value,
                        slug: editingProduct.id
                          ? editingProduct.slug
                          : slugify(e.target.value),
                      })
                    }
                    className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                  />
                </div>
                <div>
                  <label className="block text-xs text-oat mb-1">Slug *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.slug}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        slug: slugify(e.target.value),
                      })
                    }
                    className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                  />
                </div>
                <div>
                  <label className="block text-xs text-oat mb-1">Category *</label>
                  <select
                    value={editingProduct.category_id}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category_id: e.target.value,
                      })
                    }
                    className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-oat mb-1">
                    Starting Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: Number(e.target.value),
                      })
                    }
                    className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-oat mb-1">
                  One-line Short Description *
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.short_description}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      short_description: e.target.value,
                    })
                  }
                  className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                />
              </div>

              <div>
                <label className="block text-xs text-oat mb-1">
                  Full Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      description: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                />
              </div>

              {/* Multi-Image Upload with Compression & Reordering */}
              <div className="space-y-3">
                <label className="block text-xs text-oat">
                  Product Photos (Camera/gallery upload, auto-compressed, reorder arrows)
                </label>
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    if (e.dataTransfer.files?.length) {
                      void handleImageFiles(e.dataTransfer.files);
                    }
                  }}
                  className={cn(
                    "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition min-h-[100px]",
                    dragOver
                      ? "border-gold-bright bg-gold/15"
                      : "border-gold/40 bg-surface/50"
                  )}
                >
                  <UploadCloud className="h-7 w-7 text-gold-bright mb-2" aria-hidden="true" />
                  <p className="text-xs text-oat">
                    {uploadingImage
                      ? "Compressing & uploading photo..."
                      : "Tap to pick/capture photos, or drag & drop"}
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        void handleImageFiles(e.target.files);
                      }
                    }}
                    className="visually-hidden"
                  />
                </label>

                {editingProduct.images.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {editingProduct.images.map((img, idx) => (
                      <div
                        key={img.url + idx}
                        className="rounded-xl border border-gold/40 bg-surface p-2 space-y-1.5"
                      >
                        <div className="relative h-20 w-24 overflow-hidden rounded-lg">
                          <Image
                            src={img.url}
                            alt={img.alt}
                            fill
                            sizes="96px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            aria-label="Move image left"
                            className="inline-flex h-10 w-8 items-center justify-center text-oat hover:text-cream"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProduct({
                                ...editingProduct,
                                images: editingProduct.images.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            aria-label="Remove image"
                            className="inline-flex h-10 w-8 items-center justify-center text-rose"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            aria-label="Move image right"
                            className="inline-flex h-10 w-8 items-center justify-center text-oat hover:text-cream"
                          >
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Tags */}
              <div>
                <span className="block text-xs text-oat mb-1.5">Tags</span>
                <div className="flex flex-wrap gap-2">
                  {ALL_TAGS.map((tag) => {
                    const checked = editingProduct.tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            tags: checked
                              ? editingProduct.tags.filter((t) => t !== tag)
                              : [...editingProduct.tags, tag],
                          })
                        }
                        className={cn(
                          "min-h-[44px] rounded-full border px-4 py-1.5 text-xs font-semibold",
                          checked
                            ? "border-gold-bright bg-gold-bright text-ink"
                            : "border-gold/30 text-cream"
                        )}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-oat mb-1">
                    Ingredients *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={editingProduct.ingredients}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        ingredients: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                  />
                </div>
                <div>
                  <label className="block text-xs text-oat mb-1">Allergens *</label>
                  <textarea
                    rows={2}
                    required
                    value={editingProduct.allergens}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        allergens: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                  />
                </div>
                <div>
                  <label className="block text-xs text-oat mb-1">
                    Shelf Life *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.shelf_life}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        shelf_life: e.target.value,
                      })
                    }
                    className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                  />
                </div>
                <div>
                  <label className="block text-xs text-oat mb-1">
                    Serving Size *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.serving_size}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        serving_size: e.target.value,
                      })
                    }
                    className="min-h-[44px] w-full rounded-xl border border-gold/40 bg-surface px-3 py-2 text-base lg:text-sm text-cream"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex min-h-[44px] items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editingProduct.is_available}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        is_available: e.target.checked,
                      })
                    }
                    className="h-5 w-5 accent-gold-bright"
                  />
                  Available for Order
                </label>
                <label className="inline-flex min-h-[44px] items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editingProduct.is_featured}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        is_featured: e.target.checked,
                      })
                    }
                    className="h-5 w-5 accent-gold-bright"
                  />
                  Featured on Landing Carousel
                </label>
              </div>
            </div>

            <div
              style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
              className="flex justify-end gap-3 border-t border-gold/25 px-5 py-3.5 shrink-0 bg-darker"
            >
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="min-h-[46px] rounded-full border border-gold/40 px-5 py-2 text-sm font-semibold text-cream"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[46px] rounded-full bg-gradient-to-r from-gold to-gold-bright px-7 py-2 text-sm font-bold text-ink shadow-lg"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
