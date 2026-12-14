"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  GripVertical,
  Layers,
  Loader2,
  Plus,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { Category, Product, SiteStats, TagFilter } from "@/types";
import { cn, formatINR, slugify } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

const categoryFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Category name must be at least 2 characters.").max(80),
  slug: z.string().trim().min(2, "Slug is required.").max(90),
  description: z.string().trim().max(300),
  icon: z.string().trim().max(40),
  color: z.string().trim().max(30),
  is_visible: z.boolean(),
  sort_order: z.number().int(),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

const tagFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Tag name must be at least 2 characters.").max(50),
  slug: z.string().trim().min(2, "Slug is required.").max(60),
  color: z.string().trim().max(30),
  is_visible: z.boolean(),
  sort_order: z.number().int(),
});

type TagFormValues = z.infer<typeof tagFormSchema>;

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 20000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export function AdminCategoriesClient({
  initialCategories,
  initialTags,
  initialProducts,
  initialStats,
}: {
  initialCategories?: Category[];
  initialTags?: TagFilter[];
  initialProducts?: Product[];
  initialStats?: SiteStats;
}) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(!initialCategories);
  const [categories, setCategories] = useState<Category[]>(initialCategories ?? []);
  const [tags, setTags] = useState<TagFilter[]>(initialTags ?? []);
  const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
  const [stats, setStats] = useState<SiteStats | null>(initialStats ?? null);

  // Reorder state
  const [dragCatId, setDragCatId] = useState<string | null>(null);
  const [catOrderDirty, setCatOrderDirty] = useState(false);
  const [savingCatOrder, setSavingCatOrder] = useState(false);

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catSlugLocked, setCatSlugLocked] = useState(false);

  // Category delete modal
  const [deleteCatTarget, setDeleteCatTarget] = useState<Category | null>(null);
  const [reassignTo, setReassignTo] = useState<string>("");
  const [deletingCat, setDeletingCat] = useState(false);

  // Manage products inside a category modal
  const [assignCatTarget, setAssignCatTarget] = useState<Category | null>(null);
  const [assignedIds, setAssignedIds] = useState<string[]>([]);
  const [savingAssignments, setSavingAssignments] = useState(false);

  // Tag modal
  const [tagModalOpen, setTagModalOpen] = useState(false);
  const [tagSlugLocked, setTagSlugLocked] = useState(false);
  const [catFormError, setCatFormError] = useState<string | null>(null);
  const [tagFormError, setTagFormError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const catForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      icon: "",
      color: "#C9A24A",
      is_visible: true,
      sort_order: 0,
    },
  });

  const tagForm = useForm<TagFormValues>({
    resolver: zodResolver(tagFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      color: "#4F6B3A",
      is_visible: true,
      sort_order: 0,
    },
  });

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [catRes, statsRes] = await Promise.all([
        fetchWithTimeout("/api/admin/categories"),
        fetchWithTimeout("/api/admin/stats"),
      ]);
      if (catRes.ok) {
        const d = (await catRes.json()) as {
          categories: Category[];
          tags: TagFilter[];
          products: Product[];
        };
        setCategories(d.categories || []);
        setTags(d.tags || []);
        setProducts(d.products || []);
      }
      if (statsRes.ok) {
        const s = (await statsRes.json()) as { stats: SiteStats };
        setStats(s.stats);
      }
    } catch {
      showToast("Network error while refreshing categories.", "error");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (initialCategories) return;
    let cancelled = false;
    (async () => {
      try {
        const [catRes, statsRes] = await Promise.all([
          fetch("/api/admin/categories"),
          fetch("/api/admin/stats"),
        ]);
        if (cancelled) return;
        if (catRes.ok) {
          const d = (await catRes.json()) as {
            categories: Category[];
            tags: TagFilter[];
            products: Product[];
          };
          setCategories(d.categories || []);
          setTags(d.tags || []);
          setProducts(d.products || []);
        }
        if (statsRes.ok) {
          const s = (await statsRes.json()) as { stats: SiteStats };
          setStats(s.stats);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialCategories]);

  const productCountByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      if (p.is_archived) continue;
      const ids = p.category_ids?.length ? p.category_ids : [p.category_id];
      for (const cid of new Set(ids)) {
        map.set(cid, (map.get(cid) || 0) + 1);
      }
    }
    return map;
  }, [products]);

  const watchedCatName = catForm.watch("name");
  useEffect(() => {
    if (catModalOpen && !catSlugLocked && !catForm.getValues("id")) {
      catForm.setValue("slug", slugify(watchedCatName || ""), {
        shouldValidate: false,
      });
    }
  }, [watchedCatName, catSlugLocked, catModalOpen, catForm]);

  const watchedTagName = tagForm.watch("name");
  useEffect(() => {
    if (tagModalOpen && !tagSlugLocked && !tagForm.getValues("id")) {
      tagForm.setValue("slug", slugify(watchedTagName || ""), {
        shouldValidate: false,
      });
    }
  }, [watchedTagName, tagSlugLocked, tagModalOpen, tagForm]);

  const openNewCategory = () => {
    catForm.reset({
      id: undefined,
      name: "",
      slug: "",
      description: "",
      icon: "",
      color: "#C9A24A",
      is_visible: true,
      sort_order: categories.length,
    });
    setCatSlugLocked(false);
    setCatFormError(null);
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    catForm.reset({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
      icon: cat.icon || "",
      color: cat.color || "#C9A24A",
      is_visible: cat.is_visible !== false,
      sort_order: cat.sort_order ?? 0,
    });
    setCatSlugLocked(true);
    setCatFormError(null);
    setCatModalOpen(true);
  };

  const onInvalidCategory = (errs: FieldErrors<CategoryFormValues>) => {
    const msg =
      errs.name?.message ||
      errs.slug?.message ||
      "Please check the category name and slug.";
    setCatFormError(msg);
    showToast(msg, "error");
  };

  const onSaveCategory = catForm.handleSubmit(async (values) => {
    setCatFormError(null);
    try {
      const res = await fetchWithTimeout("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as {
        category?: Category;
        error?: string;
      };
      if (!res.ok || !data.category) {
        const msg = data.error || "Could not save category.";
        setCatFormError(msg);
        showToast(msg, "error");
        return;
      }
      const saved = data.category;
      setCategories((prev) => {
        const exists = prev.some((c) => c.id === saved.id);
        return exists
          ? prev.map((c) => (c.id === saved.id ? saved : c))
          : [...prev, saved];
      });
      setCatModalOpen(false);
      setActionNotice({
        tone: "success",
        text: `Saved category "${saved.name}" successfully.`,
      });
      showToast(`Saved category "${saved.name}"`);
      void loadData(true);
    } catch {
      const msg = "Network error while saving category.";
      setCatFormError(msg);
      showToast(msg, "error");
    }
  }, onInvalidCategory);

  const toggleCategoryVisibility = async (cat: Category) => {
    try {
      const res = await fetchWithTimeout("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...cat,
          description: cat.description || "",
          icon: cat.icon || "",
          color: cat.color || "",
          is_visible: cat.is_visible === false,
        }),
      });
      if (res.ok) {
        showToast(
          cat.is_visible === false
            ? `"${cat.name}" is now visible on site`
            : `"${cat.name}" hidden from public filters`
        );
        await loadData(true);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Could not update category visibility.", "error");
      }
    } catch {
      showToast("Network error while updating category visibility.", "error");
    }
  };

  const moveCategory = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const copy = [...categories];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setCategories(copy.map((c, i) => ({ ...c, sort_order: i })));
    setCatOrderDirty(true);
  };

  const handleCategoryDrop = (targetId: string) => {
    if (!dragCatId || dragCatId === targetId) {
      setDragCatId(null);
      return;
    }
    const copy = [...categories];
    const from = copy.findIndex((c) => c.id === dragCatId);
    const to = copy.findIndex((c) => c.id === targetId);
    if (from === -1 || to === -1) return;
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    setCategories(copy.map((c, i) => ({ ...c, sort_order: i })));
    setDragCatId(null);
    setCatOrderDirty(true);
  };

  const saveCategoryOrder = async () => {
    setSavingCatOrder(true);
    try {
      const res = await fetchWithTimeout("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "reorder",
          orderedIds: categories.map((c) => c.id),
        }),
      });
      if (res.ok) {
        setCatOrderDirty(false);
        setActionNotice({ tone: "success", text: "Category order saved." });
        showToast("Category order saved");
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Could not save category order.", "error");
      }
    } catch {
      showToast("Network error while saving category order.", "error");
    } finally {
      setSavingCatOrder(false);
    }
  };

  const openDeleteCategory = (cat: Category) => {
    const firstAlt = categories.find((c) => c.id !== cat.id)?.id || "";
    setReassignTo(firstAlt);
    setDeleteCatTarget(cat);
  };

  const confirmDeleteCategory = async () => {
    if (!deleteCatTarget) return;
    setDeletingCat(true);
    try {
      const url = `/api/admin/categories?id=${encodeURIComponent(deleteCatTarget.id)}${
        reassignTo ? `&reassignTo=${encodeURIComponent(reassignTo)}` : ""
      }`;
      const res = await fetchWithTimeout(url, { method: "DELETE" });
      if (res.ok) {
        const name = deleteCatTarget.name;
        setDeleteCatTarget(null);
        setActionNotice({ tone: "success", text: `Deleted category "${name}".` });
        showToast(`Deleted category "${name}"`);
        await loadData(true);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Could not delete category.", "error");
      }
    } catch {
      showToast("Network error while deleting category.", "error");
    } finally {
      setDeletingCat(false);
    }
  };

  const openAssignProducts = (cat: Category) => {
    const assigned = products
      .filter((p) => {
        if (p.is_archived) return false;
        const ids = p.category_ids?.length ? p.category_ids : [p.category_id];
        return ids.includes(cat.id);
      })
      .map((p) => p.id);
    setAssignedIds(assigned);
    setAssignCatTarget(cat);
  };

  const toggleProductAssignment = (productId: string) => {
    setAssignedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const moveAssignedProduct = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= assignedIds.length) return;
    const copy = [...assignedIds];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setAssignedIds(copy);
  };

  const saveCategoryAssignments = async () => {
    if (!assignCatTarget) return;
    setSavingAssignments(true);
    try {
      const res = await fetchWithTimeout("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "assign_products",
          categoryId: assignCatTarget.id,
          productIds: assignedIds,
        }),
      });
      if (res.ok) {
        const catName = assignCatTarget.name;
        setAssignCatTarget(null);
        setActionNotice({
          tone: "success",
          text: `Updated product list in "${catName}".`,
        });
        showToast(`Updated products in "${catName}"`);
        await loadData(true);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Could not update category products.", "error");
      }
    } catch {
      showToast("Network error while updating category products.", "error");
    } finally {
      setSavingAssignments(false);
    }
  };

  const toggleHideEmptyCategories = async () => {
    if (!stats) return;
    const nextVal = !stats.hide_empty_categories;
    try {
      const res = await fetchWithTimeout("/api/admin/stats", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...stats,
          hide_empty_categories: nextVal,
        }),
      });
      if (res.ok) {
        const { stats: updated } = (await res.json()) as { stats: SiteStats };
        setStats(updated);
        showToast(
          nextVal
            ? "Empty categories hidden from public filters"
            : "All visible categories shown on public filters"
        );
      } else {
        showToast("Could not update filter setting.", "error");
      }
    } catch {
      showToast("Network error while updating filter setting.", "error");
    }
  };

  const openNewTag = () => {
    tagForm.reset({
      id: undefined,
      name: "",
      slug: "",
      color: "#4F6B3A",
      is_visible: true,
      sort_order: tags.length,
    });
    setTagSlugLocked(false);
    setTagFormError(null);
    setTagModalOpen(true);
  };

  const onInvalidTag = (errs: FieldErrors<TagFormValues>) => {
    const msg =
      errs.name?.message ||
      errs.slug?.message ||
      "Please enter a valid tag name and slug.";
    setTagFormError(msg);
    showToast(msg, "error");
  };

  const onSaveTag = tagForm.handleSubmit(async (values) => {
    setTagFormError(null);
    try {
      const res = await fetchWithTimeout("/api/admin/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as {
        tag?: TagFilter;
        error?: string;
      };
      if (res.ok && data.tag) {
        const savedTag = data.tag;
        setTags((prev) => [...prev, savedTag]);
        setTagModalOpen(false);
        setActionNotice({
          tone: "success",
          text: `Saved tag filter "${savedTag.name}".`,
        });
        showToast(`Saved tag filter "${savedTag.name}"`);
        void loadData(true);
      } else {
        const msg = data.error || "Could not save tag.";
        setTagFormError(msg);
        showToast(msg, "error");
      }
    } catch {
      const msg = "Network error while saving tag.";
      setTagFormError(msg);
      showToast(msg, "error");
    }
  }, onInvalidTag);

  const toggleTagVisibility = async (tag: TagFilter) => {
    try {
      const res = await fetchWithTimeout("/api/admin/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...tag,
          color: tag.color || "",
          is_visible: !tag.is_visible,
        }),
      });
      if (res.ok) {
        showToast(
          !tag.is_visible
            ? `Tag "${tag.name}" shown in filters`
            : `Tag "${tag.name}" hidden from filters`
        );
        await loadData(true);
      } else {
        showToast("Could not update tag visibility.", "error");
      }
    } catch {
      showToast("Network error while updating tag.", "error");
    }
  };

  const deleteTag = async (tag: TagFilter) => {
    if (!window.confirm(`Delete tag filter "${tag.name}"?`)) return;
    try {
      const res = await fetchWithTimeout(
        `/api/admin/tags?id=${encodeURIComponent(tag.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setActionNotice({ tone: "success", text: `Deleted tag "${tag.name}".` });
        showToast(`Deleted tag "${tag.name}"`);
        await loadData(true);
      } else {
        showToast("Could not delete tag.", "error");
      }
    } catch {
      showToast("Network error while deleting tag.", "error");
    }
  };

  const productMap = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream">
            Categories & Filters
          </h1>
          <p className="text-sm text-cream/70">
            Organise product categories, filter visibility, tag badges and category product order.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {catOrderDirty && (
            <button
              type="button"
              disabled={savingCatOrder}
              onClick={() => void saveCategoryOrder()}
              className="bg-leaf border border-leaf-badge/70 text-cream min-h-[44px] inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-md hover:brightness-110 transition"
            >
              {savingCatOrder ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save Category Order
            </button>
          )}
          <button
            type="button"
            onClick={openNewCategory}
            className="bg-gradient-to-r from-gold to-gold-bright text-ink min-h-[44px] inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-md hover:brightness-110 transition"
          >
            <FolderPlus className="h-4 w-4" />
            Add Category
          </button>
        </div>
      </div>

      {actionNotice && (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm",
            actionNotice.tone === "success"
              ? "border-leaf-badge/70 bg-leaf/35 text-cream"
              : "border-rose bg-rose-dark/60 text-white"
          )}
        >
          <div className="flex items-center gap-2.5">
            {actionNotice.tone === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-gold-bright" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-white" />
            )}
            <span className="font-medium">{actionNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            aria-label="Dismiss notice"
            className="p-1 text-cream/70 hover:text-cream"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Empty-category visibility switch */}
      {stats && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-cocoa-light/40 px-4 py-3.5">
          <div>
            <p className="text-sm font-semibold text-cream">
              Hide empty categories from public filters
            </p>
            <p className="text-xs text-cream/65">
              When enabled, categories with 0 available products stay hidden on `/products`.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void toggleHideEmptyCategories()}
            className={cn(
              "min-h-[40px] rounded-full border px-4 py-1.5 text-xs font-semibold transition",
              stats.hide_empty_categories
                ? "border-leaf bg-leaf/30 text-cream"
                : "border-gold/30 bg-cocoa-dark/60 text-cream/75"
            )}
          >
            {stats.hide_empty_categories ? "Enabled: Empty Hidden" : "Disabled: Show All"}
          </button>
        </div>
      )}

      {/* Categories List */}
      <section className="space-y-3">
        <h2 className="font-serif text-xl font-bold text-gold">
          Product Categories ({categories.length})
        </h2>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-2xl border border-gold/20 bg-cocoa-light/35"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {categories.map((cat, idx) => {
              const count = productCountByCategory.get(cat.id) || 0;
              return (
                <div
                  key={cat.id}
                  draggable
                  onDragStart={() => setDragCatId(cat.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleCategoryDrop(cat.id)}
                  className={cn(
                    "flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-gold/25 bg-cocoa-light/45 p-4 transition",
                    dragCatId === cat.id && "opacity-60"
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex flex-col items-center gap-0.5 text-cream/55 pt-1">
                      <GripVertical className="hidden sm:block h-4 w-4 cursor-grab" />
                      <div className="flex gap-0.5">
                        <button
                          type="button"
                          aria-label={`Move ${cat.name} up`}
                          disabled={idx === 0}
                          onClick={() => moveCategory(idx, -1)}
                          className="p-1 rounded hover:text-gold disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${cat.name} down`}
                          disabled={idx === categories.length - 1}
                          onClick={() => moveCategory(idx, 1)}
                          className="p-1 rounded hover:text-gold disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {cat.color && (
                          <span
                            className="inline-block h-3.5 w-3.5 rounded-full border border-cream/30"
                            style={{ backgroundColor: cat.color }}
                          />
                        )}
                        <h3 className="font-serif text-lg font-bold text-cream">
                          {cat.icon ? `${cat.icon} ` : ""}
                          {cat.name}
                        </h3>
                        <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-gold">
                          {count} {count === 1 ? "product" : "products"}
                        </span>
                        {cat.is_visible === false && (
                          <span className="rounded-full bg-rose/20 border border-rose/40 px-2 py-0.5 text-[11px] font-semibold text-rose">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-cream/65">
                        slug: /{cat.slug}
                        {cat.description ? ` · ${cat.description}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openAssignProducts(cat)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-cocoa-dark/60 px-3.5 py-1 text-xs font-semibold text-cream hover:border-gold"
                    >
                      <Layers className="h-3.5 w-3.5 text-gold" />
                      Products ({count})
                    </button>

                    <button
                      type="button"
                      onClick={() => void toggleCategoryVisibility(cat)}
                      className="min-h-[38px] min-w-[38px] grid place-items-center rounded-full border border-gold/25 text-cream/80 hover:border-gold"
                      title={cat.is_visible === false ? "Show on public filters" : "Hide from public filters"}
                    >
                      {cat.is_visible === false ? (
                        <EyeOff className="h-4 w-4 text-rose" />
                      ) : (
                        <Eye className="h-4 w-4 text-leaf-light" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      className="min-h-[38px] inline-flex items-center gap-1 rounded-full bg-gold/20 border border-gold/35 px-3 py-1 text-xs font-semibold text-gold hover:bg-gold hover:text-cocoa-dark"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => openDeleteCategory(cat)}
                      aria-label={`Delete category ${cat.name}`}
                      className="min-h-[38px] min-w-[38px] grid place-items-center rounded-full border border-rose/35 text-rose hover:bg-rose/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Tag Filters Section */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-bold text-gold">
              Dietary & Highlight Tag Filters ({tags.length})
            </h2>
            <p className="text-xs text-cream/65">
              These tags appear in the sidebar / filter sheet on `/products`.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewTag}
            className="border border-gold/35 bg-darker/60 text-cream hover:border-gold-bright min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition"
          >
            <Plus className="h-4 w-4" />
            Add Tag Filter
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-cocoa-light/40 p-3.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Tag className="h-4 w-4 text-gold shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-cream truncate">{tag.name}</p>
                  <p className="text-[11px] text-cream/55 truncate">/{tag.slug}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void toggleTagVisibility(tag)}
                  className={cn(
                    "min-h-[34px] rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                    tag.is_visible
                      ? "border-leaf/50 bg-leaf/25 text-cream"
                      : "border-rose/40 bg-rose/20 text-rose"
                  )}
                >
                  {tag.is_visible ? "Visible" : "Hidden"}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteTag(tag)}
                  aria-label={`Delete tag ${tag.name}`}
                  className="min-h-[34px] min-w-[34px] grid place-items-center rounded-full border border-rose/35 text-rose hover:bg-rose/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Category Create/Edit Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-gold/40 bg-cocoa p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-cream">
                {catForm.watch("id") ? "Edit Category" : "Create Category"}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="min-h-[40px] min-w-[40px] grid place-items-center rounded-full border border-gold/25 text-cream/75"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form noValidate onSubmit={onSaveCategory} className="space-y-4">
              {catFormError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose bg-rose-dark/90 p-3 text-xs font-medium text-white"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{catFormError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1">
                  Category Name *
                </label>
                <input
                  {...catForm.register("name")}
                  placeholder="e.g. Millet & Healthy Snacks"
                  className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream"
                />
                {catForm.formState.errors.name && (
                  <p className="mt-1 text-xs text-rose">
                    {catForm.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1">
                  URL Slug *
                </label>
                <input
                  {...catForm.register("slug", {
                    onChange: () => setCatSlugLocked(true),
                  })}
                  className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  {...catForm.register("description")}
                  className="w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 p-3 text-base text-cream"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1">
                    Emoji / Short Icon
                  </label>
                  <input
                    {...catForm.register("icon")}
                    placeholder="e.g. 🍪"
                    className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1">
                    Accent Hex
                  </label>
                  <input
                    {...catForm.register("color")}
                    placeholder="#C9A24A"
                    className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 text-sm text-cream cursor-pointer">
                <input
                  type="checkbox"
                  {...catForm.register("is_visible")}
                  className="h-4 w-4 accent-gold"
                />
                <span>Visible in public storefront filters</span>
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="border border-gold/35 bg-darker/60 text-cream hover:border-gold-bright min-h-[44px] rounded-full px-5 py-2 text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={catForm.formState.isSubmitting}
                  className="bg-gradient-to-r from-gold to-gold-bright text-ink min-h-[44px] rounded-full px-6 py-2 text-sm font-bold shadow-md hover:brightness-110 transition"
                >
                  {catForm.formState.isSubmitting ? "Saving…" : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation with Reassignment */}
      {deleteCatTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-rose/50 bg-cocoa p-6 shadow-2xl space-y-4">
            <h2 className="font-serif text-2xl font-bold text-cream">
              Delete Category &ldquo;{deleteCatTarget.name}&rdquo;?
            </h2>
            <p className="text-sm text-cream/80">
              There are{" "}
              <strong>
                {productCountByCategory.get(deleteCatTarget.id) || 0} product(s)
              </strong>{" "}
              currently using this category. Deleting this category will{" "}
              <strong>never delete any products</strong>.
            </p>

            {categories.filter((c) => c.id !== deleteCatTarget.id).length > 0 && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                  Reassign products to another category (optional)
                </label>
                <select
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3 text-base text-cream"
                >
                  <option value="">Do not reassign (only unlink)</option>
                  {categories
                    .filter((c) => c.id !== deleteCatTarget.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deletingCat}
                onClick={() => setDeleteCatTarget(null)}
                className="border border-gold/35 bg-darker/60 text-cream hover:border-gold-bright min-h-[44px] rounded-full px-5 py-2 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingCat}
                onClick={() => void confirmDeleteCategory()}
                className="min-h-[44px] rounded-full bg-rose px-5 py-2 text-sm font-semibold text-white"
              >
                {deletingCat ? "Deleting…" : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign & Reorder Products inside Category Modal */}
      {assignCatTarget && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/75 sm:p-4 backdrop-blur-sm">
          <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-gold/40 bg-cocoa shadow-2xl">
            <div className="flex items-center justify-between border-b border-gold/25 bg-cocoa-dark/80 px-5 py-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-cream">
                  Products in &ldquo;{assignCatTarget.name}&rdquo;
                </h2>
                <p className="text-xs text-cream/65">
                  Check items to include, or reorder selected items below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignCatTarget(null)}
                className="min-h-[40px] min-w-[40px] grid place-items-center rounded-full border border-gold/25 text-cream/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5">
              {assignedIds.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                    Selected Order ({assignedIds.length})
                  </p>
                  <div className="space-y-1.5">
                    {assignedIds.map((pid, idx) => {
                      const p = productMap.get(pid);
                      if (!p) return null;
                      return (
                        <div
                          key={pid}
                          className="flex items-center justify-between gap-2 rounded-xl border border-gold/30 bg-gold/10 px-3 py-2"
                        >
                          <span className="text-sm font-medium text-cream truncate">
                            {idx + 1}. {p.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveAssignedProduct(idx, -1)}
                              className="p-1.5 rounded border border-gold/25 text-cream/80 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === assignedIds.length - 1}
                              onClick={() => moveAssignedProduct(idx, 1)}
                              className="p-1.5 rounded border border-gold/25 text-cream/80 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                  All Active Products
                </p>
                <div className="space-y-2">
                  {products
                    .filter((p) => !p.is_archived)
                    .map((p) => {
                      const checked = assignedIds.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-xl border p-3 cursor-pointer transition",
                            checked
                              ? "border-gold bg-gold/10"
                              : "border-gold/20 bg-cocoa-light/30 hover:border-gold/40"
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProductAssignment(p.id)}
                              className="h-4 w-4 accent-gold"
                            />
                            <span className="text-sm font-medium text-cream truncate">
                              {p.name}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-gold shrink-0">
                            {formatINR(p.price)}
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-gold/25 bg-cocoa-dark/90 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setAssignCatTarget(null)}
                className="border border-gold/35 bg-darker/60 text-cream hover:border-gold-bright min-h-[44px] rounded-full px-5 py-2 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingAssignments}
                onClick={() => void saveCategoryAssignments()}
                className="bg-gradient-to-r from-gold to-gold-bright text-ink min-h-[44px] rounded-full px-6 py-2 text-sm font-bold shadow-md hover:brightness-110 transition"
              >
                {savingAssignments ? "Saving…" : "Save Category Products"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tag Filter Modal */}
      {tagModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-gold/40 bg-cocoa p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-cream">
                Add Tag Filter
              </h2>
              <button
                type="button"
                onClick={() => setTagModalOpen(false)}
                className="min-h-[40px] min-w-[40px] grid place-items-center rounded-full border border-gold/25 text-cream/75"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form noValidate onSubmit={onSaveTag} className="space-y-4">
              {tagFormError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose bg-rose-dark/90 p-3 text-xs font-medium text-white"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{tagFormError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1">
                  Tag Name *
                </label>
                <input
                  {...tagForm.register("name")}
                  placeholder="e.g. Gluten-free"
                  className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream"
                />
                {tagForm.formState.errors.name && (
                  <p className="mt-1 text-xs text-rose">
                    {tagForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1">
                  Slug *
                </label>
                <input
                  {...tagForm.register("slug", {
                    onChange: () => setTagSlugLocked(true),
                  })}
                  className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream"
                />
                {tagForm.formState.errors.slug && (
                  <p className="mt-1 text-xs text-rose">
                    {tagForm.formState.errors.slug.message}
                  </p>
                )}
              </div>
              <label className="flex items-center gap-3 text-sm text-cream cursor-pointer">
                <input
                  type="checkbox"
                  {...tagForm.register("is_visible")}
                  className="h-4 w-4 accent-gold"
                />
                <span>Show in storefront filter sidebar</span>
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTagModalOpen(false)}
                  className="border border-gold/35 bg-darker/60 text-cream hover:border-gold-bright min-h-[44px] rounded-full px-5 py-2 text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={tagForm.formState.isSubmitting}
                  className="bg-gradient-to-r from-gold to-gold-bright text-ink min-h-[44px] rounded-full px-6 py-2 text-sm font-bold shadow-md hover:brightness-110 transition"
                >
                  Save Tag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
