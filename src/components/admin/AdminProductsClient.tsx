"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useFieldArray, Controller, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  Archive,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CheckSquare,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Square,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Category, Product, TagFilter } from "@/types";
import { calculateKgCost, cn, formatINR, isPerKgProduct, slugify } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 25000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

const productFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Product name must be at least 2 characters.").max(120),
  slug: z.string().trim().min(2, "URL slug is required.").max(140),
  short_description: z
    .string()
    .trim()
    .min(5, "Short description must be at least 5 characters.")
    .max(220),
  description: z
    .string()
    .trim()
    .min(10, "Full description must be at least 10 characters.")
    .max(3000),
  price: z.number().positive("Base price must be greater than ₹0."),
  pricing_type: z.enum(["fixed", "per_kg"]),
  price_per_kg: z.number().nonnegative().nullable().optional(),
  variants: z.array(
    z.object({
      label: z.string().trim().min(1, "Variant label is required."),
      price: z.number().positive("Price must be > 0."),
      weight: z.string().trim().optional(),
    })
  ),
  category_id: z.string().min(1, "Select at least one category."),
  category_ids: z.array(z.string()).min(1, "Select at least one category."),
  tags: z.array(z.string()),
  ingredients: z.string().trim().min(2, "Ingredients are required.").max(1200),
  allergens: z.string().trim().min(2, "Allergen information is required.").max(600),
  shelf_life: z.string().trim().min(2, "Shelf life & storage is required.").max(350),
  serving_size: z.string().trim().min(2, "Serving size is required.").max(250),
  how_its_made: z.string().trim().max(1200).optional(),
  customisation_notes: z.string().trim().max(600).optional(),
  is_featured: z.boolean(),
  is_available: z.boolean(),
  is_published: z.boolean(),
  is_archived: z.boolean(),
  sort_order: z.number().int(),
  seo_title: z.string().trim().max(160).optional(),
  seo_description: z.string().trim().max(320).optional(),
  images: z.array(
    z.object({
      id: z.string().optional(),
      url: z.string().min(1),
      alt: z.string(),
      sort_order: z.number().int(),
    })
  ),
}).superRefine((val, ctx) => {
  if (val.pricing_type === "per_kg" && (!val.price_per_kg || val.price_per_kg <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["price_per_kg"],
      message: "Enter a price per kg greater than ₹0.",
    });
  }
});

type ProductFormValues = z.infer<typeof productFormSchema>;

async function compressImageToWebP(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 350 * 1024) {
    return file;
  }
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

function uploadFileWithProgress(
  file: File,
  onProgress: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}") as {
          url?: string;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && data.url) {
          resolve(data.url);
        } else {
          reject(new Error(data.error || "Upload failed."));
        }
      } catch {
        reject(new Error("Upload failed."));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    const formData = new FormData();
    formData.append("file", file);
    xhr.send(formData);
  });
}

function productToFormValues(
  product: Product | null,
  categories: Category[]
): ProductFormValues {
  if (!product) {
    const defaultCatId = categories[0]?.id ?? "";
    return {
      id: undefined,
      name: "",
      slug: "",
      short_description: "",
      description: "",
      price: 250,
      pricing_type: "fixed",
      price_per_kg: 600,
      variants: [{ label: "250g Box", price: 250, weight: "250g" }],
      category_id: defaultCatId,
      category_ids: defaultCatId ? [defaultCatId] : [],
      tags: ["Eggless"],
      ingredients: "",
      allergens: "Prepared in a kitchen handling nuts, dairy, sesame, and wheat.",
      shelf_life: "Best within 7 days in an airtight container at cool room temperature.",
      serving_size: "Approx. 250g per pack",
      how_its_made: "",
      customisation_notes: "Custom gift boxes and festive messages available on request.",
      is_featured: false,
      is_available: true,
      is_published: true,
      is_archived: false,
      sort_order: 0,
      seo_title: "",
      seo_description: "",
      images: [],
    };
  }

  const catIds =
    product.category_ids && product.category_ids.length > 0
      ? product.category_ids
      : product.category_id
        ? [product.category_id]
        : categories[0]?.id
          ? [categories[0].id]
          : [];

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    short_description: product.short_description,
    description: product.description,
    price: product.price,
    pricing_type: isPerKgProduct(product) ? "per_kg" : "fixed",
    price_per_kg:
      product.price_per_kg && product.price_per_kg > 0
        ? product.price_per_kg
        : product.price,
    variants: product.variants ?? [],
    category_id: catIds[0] ?? product.category_id ?? "",
    category_ids: catIds,
    tags: product.tags ?? [],
    ingredients: product.ingredients,
    allergens: product.allergens,
    shelf_life: product.shelf_life,
    serving_size: product.serving_size,
    how_its_made: product.how_its_made ?? "",
    customisation_notes: product.customisation_notes ?? "",
    is_featured: Boolean(product.is_featured),
    is_available: product.is_available ?? true,
    is_published: product.is_published ?? true,
    is_archived: product.is_archived ?? false,
    sort_order: product.sort_order ?? 0,
    seo_title: product.seo_title ?? "",
    seo_description: product.seo_description ?? "",
    images: (product.images ?? []).map((img, idx) => ({
      id: img.id,
      url: img.url,
      alt: img.alt || product.name,
      sort_order: idx,
    })),
  };
}

export function AdminProductsClient({
  initialProducts,
  initialCategories,
  initialTags,
  initialOpenNew = false,
}: {
  initialProducts?: Product[];
  initialCategories?: Category[];
  initialTags?: TagFilter[];
  initialOpenNew?: boolean;
}) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(!initialProducts);
  const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
  const [categories, setCategories] = useState<Category[]>(initialCategories ?? []);
  const [tags, setTags] = useState<TagFilter[]>(initialTags ?? []);

  // Filters & search
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft" | "archived" | "featured"
  >("all");
  const [sortBy, setSortBy] = useState<
    "manual" | "name" | "price-asc" | "price-desc" | "newest"
  >("manual");
  const [pageSize, setPageSize] = useState(20);

  // Selection & bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategoryId, setBulkCategoryId] = useState<string>(
    initialCategories?.[0]?.id ?? ""
  );
  const [bulkBusy, setBulkBusy] = useState(false);

  // Drag reorder
  const [dragProductId, setDragProductId] = useState<string | null>(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Editor modal
  const [editorOpen, setEditorOpen] = useState(Boolean(initialOpenNew));
  const [slugLocked, setSlugLocked] = useState(false);
  const [customTagInput, setCustomTagInput] = useState("");
  const [uploadingPct, setUploadingPct] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [newlyUploadedUrls, setNewlyUploadedUrls] = useState<string[]>([]);
  const [removedSavedUrls, setRemovedSavedUrls] = useState<string[]>([]);
  const [dragImgIdx, setDragImgIdx] = useState<number | null>(null);
  const [savedProductSlug, setSavedProductSlug] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    tone: "success" | "error";
    text: string;
    slug?: string;
  } | null>(null);
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: productToFormValues(null, initialCategories ?? []),
  });

  const {
    fields: variantFields,
    append: appendVariant,
    remove: removeVariant,
  } = useFieldArray({ control: form.control, name: "variants" });

  const {
    fields: imageFields,
    append: appendImage,
    remove: removeImage,
    move: moveImage,
  } = useFieldArray({ control: form.control, name: "images" });

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetchWithTimeout("/api/admin/products");
        if (!res.ok) {
          showToast("Could not load products.", "error");
          return;
        }
        const data = (await res.json()) as {
          products: Product[];
          categories: Category[];
          tags: TagFilter[];
        };
        setProducts(data.products || []);
        setCategories(data.categories || []);
        setTags(data.tags || []);
        if (data.categories?.[0]?.id) {
          setBulkCategoryId((prev) => prev || data.categories[0].id);
        }
      } catch {
        showToast("Network error while refreshing products.", "error");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (initialProducts) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/products");
        if (!res.ok) {
          if (!cancelled) showToast("Could not load products.", "error");
          return;
        }
        const data = (await res.json()) as {
          products: Product[];
          categories: Category[];
          tags: TagFilter[];
        };
        if (cancelled) return;
        setProducts(data.products || []);
        setCategories(data.categories || []);
        setTags(data.tags || []);
        if (data.categories?.[0]?.id) {
          setBulkCategoryId((prev) => prev || data.categories[0].id);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialProducts, showToast]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (statusFilter === "published" && (!p.is_published || p.is_archived)) return false;
      if (statusFilter === "draft" && (p.is_published || p.is_archived)) return false;
      if (statusFilter === "archived" && !p.is_archived) return false;
      if (statusFilter === "featured" && (!p.is_featured || p.is_archived)) return false;
      if (statusFilter === "all" && p.is_archived) return false;

      if (categoryFilter !== "all") {
        const ids = p.category_ids?.length ? p.category_ids : [p.category_id];
        if (!ids.includes(categoryFilter)) return false;
      }

      if (q) {
        const hay = `${p.name} ${p.slug} ${p.short_description} ${(p.tags || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "manual") {
      return [...list].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
      );
    }
    if (sortBy === "name") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  const visibleProducts = filteredProducts.slice(0, pageSize);
  const canReorderManually =
    sortBy === "manual" && !search.trim() && categoryFilter === "all" && statusFilter === "all";

  const openNewProduct = () => {
    form.reset(productToFormValues(null, categories));
    setSlugLocked(false);
    setUploadError(null);
    setFormError(null);
    setNewlyUploadedUrls([]);
    setRemovedSavedUrls([]);
    setSavedProductSlug(null);
    setEditorOpen(true);
  };

  const openEditProduct = (product: Product) => {
    form.reset(productToFormValues(product, categories));
    setSlugLocked(true);
    setUploadError(null);
    setFormError(null);
    setNewlyUploadedUrls([]);
    setRemovedSavedUrls([]);
    setSavedProductSlug(product.is_published !== false ? product.slug : null);
    setEditorOpen(true);
  };

  const closeEditor = async () => {
    if (
      form.formState.isDirty &&
      !window.confirm("You have unsaved changes. Discard them?")
    ) {
      return;
    }
    // Clean up newly uploaded temp images that were never saved
    for (const url of newlyUploadedUrls) {
      await fetch("/api/admin/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      }).catch(() => null);
    }
    setNewlyUploadedUrls([]);
    setRemovedSavedUrls([]);
    setEditorOpen(false);
  };

  const watchedName = form.watch("name");
  useEffect(() => {
    if (editorOpen && !slugLocked && !form.getValues("id")) {
      form.setValue("slug", slugify(watchedName || ""), { shouldValidate: false });
    }
  }, [watchedName, slugLocked, editorOpen, form]);

  const handleImageFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    const files = Array.from(fileList);

    for (const rawFile of files) {
      if (!ALLOWED_IMAGE_TYPES.has(rawFile.type)) {
        setUploadError("Only JPG, PNG, WebP, or AVIF images are allowed.");
        continue;
      }
      if (rawFile.size > MAX_UPLOAD_BYTES) {
        setUploadError(`"${rawFile.name}" exceeds the 5 MB size limit.`);
        continue;
      }

      setUploadingPct(5);
      try {
        const compressed = await compressImageToWebP(rawFile);
        const url = await uploadFileWithProgress(compressed, (pct) =>
          setUploadingPct(pct)
        );
        setNewlyUploadedUrls((prev) => [...prev, url]);
        const currentImages = form.getValues("images");
        appendImage({
          url,
          alt: form.getValues("name") || "Magizhini Home Bakes snack",
          sort_order: currentImages.length,
        });
        showToast("Image uploaded");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Upload failed.";
        setUploadError(msg);
        showToast(msg, "error");
      } finally {
        setUploadingPct(null);
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveImage = async (index: number) => {
    const img = form.getValues(`images.${index}`);
    if (!img) return;
    removeImage(index);
    if (newlyUploadedUrls.includes(img.url)) {
      setNewlyUploadedUrls((prev) => prev.filter((u) => u !== img.url));
      await fetch("/api/admin/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: img.url }),
      }).catch(() => null);
    } else if (
      img.url.startsWith("/api/uploads/") ||
      img.url.startsWith("/uploads/") ||
      img.url.includes("supabase")
    ) {
      setRemovedSavedUrls((prev) => [...prev, img.url]);
    }
  };

  const onInvalidProduct = (fieldErrors: FieldErrors<ProductFormValues>) => {
    const firstKey = Object.keys(fieldErrors)[0] as keyof ProductFormValues | undefined;
    const rawErr = firstKey ? fieldErrors[firstKey] : undefined;
    const msg =
      (rawErr && "message" in rawErr && typeof rawErr.message === "string"
        ? rawErr.message
        : null) || "Please fill in all required highlighted product details.";
    setFormError(msg);
    showToast(msg, "error");
    if (firstKey) {
      const targetEl = document.querySelector<HTMLElement>(
        `#admin-product-form [name="${String(firstKey)}"]`
      );
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        targetEl.focus({ preventScroll: true });
      }
    }
  };

  const handleSaveSubmit = form.handleSubmit(
    async (values: ProductFormValues) => {
      setFormError(null);
      try {
        const normalizedImages = values.images.map((img, i) => ({
          ...img,
          alt: img.alt.trim() || values.name,
          sort_order: i,
        }));

        const effectiveBasePrice =
          values.pricing_type === "per_kg" &&
          values.price_per_kg &&
          values.price_per_kg > 0
            ? values.price_per_kg
            : values.price;

        const payload = {
          ...values,
          price: effectiveBasePrice,
          price_per_kg:
            values.pricing_type === "per_kg" ? values.price_per_kg ?? effectiveBasePrice : null,
          category_id: values.category_ids[0] || values.category_id,
          images: normalizedImages,
        };

        const res = await fetchWithTimeout("/api/admin/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = (await res.json().catch(() => ({}))) as {
          product?: Product;
          error?: string;
          issues?: Record<string, string[] | undefined>;
        };

        if (!res.ok || !data.product) {
          const issueText = data.issues
            ? Object.values(data.issues).flat().filter(Boolean).join(" ")
            : "";
          const errMsg =
            [data.error, issueText].filter(Boolean).join(" — ") ||
            `Could not save product (HTTP ${res.status}).`;
          setFormError(errMsg);
          showToast(errMsg, "error");
          return;
        }

        const saved = data.product;

        // Clean up removed saved images in background
        if (removedSavedUrls.length > 0) {
          await Promise.allSettled(
            removedSavedUrls.map((url) =>
              fetchWithTimeout("/api/admin/upload", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url }),
              })
            )
          );
        }

        setProducts((prev) => {
          const exists = prev.some((p) => p.id === saved.id);
          return exists
            ? prev.map((p) => (p.id === saved.id ? saved : p))
            : [saved, ...prev];
        });

        setNewlyUploadedUrls([]);
        setRemovedSavedUrls([]);
        setSavedProductSlug(saved.is_published !== false ? saved.slug : null);
        form.reset(productToFormValues(saved, categories));
        setEditorOpen(false);
        setActionNotice({
          tone: "success",
          text: values.id
            ? `Updated "${saved.name}" — changes are live.`
            : `Added "${saved.name}" — now listed in your store.`,
          slug: saved.is_published !== false ? saved.slug : undefined,
        });
        showToast(`Saved "${saved.name}" — live on site`);
        void loadData(true);
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === "AbortError"
            ? "Request timed out while saving. Please try again."
            : err instanceof Error
              ? err.message
              : "Network error while saving product.";
        setFormError(msg);
        showToast(msg, "error");
      }
    },
    onInvalidProduct
  );

  const handleAddCustomTag = async () => {
    const name = customTagInput.trim();
    if (name.length < 2) {
      showToast("Enter at least 2 characters for a custom tag.", "error");
      return;
    }
    const current = form.getValues("tags");
    if (!current.includes(name)) {
      form.setValue("tags", [...current, name], { shouldDirty: true });
    }
    const existsInDb = tags.some(
      (t) => t.name.toLowerCase() === name.toLowerCase()
    );
    if (!existsInDb) {
      const res = await fetch("/api/admin/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slugify(name),
          is_visible: true,
          sort_order: tags.length,
        }),
      });
      if (res.ok) {
        const { tag } = (await res.json()) as { tag: TagFilter };
        setTags((prev) => [...prev, tag]);
      }
    }
    setCustomTagInput("");
  };

  const quickToggleProductField = async (
    product: Product,
    patch: Partial<Pick<Product, "is_available" | "is_featured" | "is_published">> & {
      toggleTag?: string;
    }
  ) => {
    setRowBusyId(product.id);
    try {
      const nextTags = patch.toggleTag
        ? product.tags.includes(patch.toggleTag)
          ? product.tags.filter((t) => t !== patch.toggleTag)
          : [...product.tags, patch.toggleTag]
        : product.tags;

      const payload = {
        ...productToFormValues(product, categories),
        is_available: patch.is_available ?? product.is_available,
        is_featured: patch.is_featured ?? product.is_featured,
        is_published: patch.is_published ?? product.is_published ?? true,
        tags: nextTags,
      };

      const res = await fetchWithTimeout("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const { product: updated } = (await res.json()) as { product: Product };
        setProducts((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        showToast(`Updated "${updated.name}"`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Quick update failed.", "error");
      }
    } catch {
      showToast("Network error while updating product.", "error");
    } finally {
      setRowBusyId(null);
    }
  };

  const handleDuplicate = async (product: Product) => {
    setRowBusyId(product.id);
    try {
      const res = await fetchWithTimeout("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "duplicate", id: product.id }),
      });
      if (res.ok) {
        await loadData(true);
        setActionNotice({
          tone: "success",
          text: `Duplicated "${product.name}" (saved as Draft).`,
        });
        showToast(`Duplicated "${product.name}" (saved as Draft)`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Could not duplicate product.", "error");
      }
    } catch {
      showToast("Network error while duplicating product.", "error");
    } finally {
      setRowBusyId(null);
    }
  };

  const handleArchiveSingle = async (product: Product) => {
    setRowBusyId(product.id);
    try {
      const res = await fetchWithTimeout("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "bulk",
          ids: [product.id],
          action: "archive",
        }),
      });
      if (res.ok) {
        await loadData(true);
        setActionNotice({
          tone: "success",
          text: `Archived "${product.name}".`,
        });
        showToast(`Archived "${product.name}"`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Could not archive product.", "error");
      }
    } catch {
      showToast("Network error while archiving product.", "error");
    } finally {
      setRowBusyId(null);
    }
  };

  const confirmDeleteSingle = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetchWithTimeout(
        `/api/admin/products?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const deletedName = deleteTarget.name;
        const deletedId = deleteTarget.id;
        setProducts((prev) => prev.filter((p) => p.id !== deletedId));
        setSelectedIds((prev) => prev.filter((id) => id !== deletedId));
        setDeleteTarget(null);
        setActionNotice({
          tone: "success",
          text: `Deleted "${deletedName}" permanently.`,
        });
        showToast(`Deleted "${deletedName}"`);
        void loadData(true);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Delete failed.", "error");
      }
    } catch {
      showToast("Network error while deleting product.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const runBulkAction = async (
    action:
      | "publish"
      | "unpublish"
      | "available"
      | "unavailable"
      | "archive"
      | "delete"
      | "assign_category"
  ) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const count = selectedIds.length;
      const res = await fetchWithTimeout("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "bulk",
          ids: selectedIds,
          action,
          categoryId: action === "assign_category" ? bulkCategoryId : undefined,
        }),
      });
      if (res.ok) {
        setSelectedIds([]);
        setBulkDeleteConfirm(false);
        await loadData(true);
        setActionNotice({
          tone: "success",
          text: `Applied "${action}" to ${count} selected product(s).`,
        });
        showToast(`Bulk action (${action}) applied to ${count} items`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Bulk action failed.", "error");
      }
    } catch {
      showToast("Network error during bulk action.", "error");
    } finally {
      setBulkBusy(false);
    }
  };

  const moveProductInList = (index: number, direction: -1 | 1) => {
    if (!canReorderManually) return;
    const sorted = [...filteredProducts];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const [moved] = sorted.splice(index, 1);
    sorted.splice(targetIdx, 0, moved);
    const reindexed = sorted.map((item, idx) => ({ ...item, sort_order: idx }));
    setProducts((prev) => {
      const archived = prev.filter((p) => p.is_archived);
      return [...reindexed, ...archived];
    });
    setOrderDirty(true);
  };

  const handleProductDrop = (targetId: string) => {
    if (!dragProductId || dragProductId === targetId || !canReorderManually) {
      setDragProductId(null);
      return;
    }
    const sorted = [...filteredProducts];
    const fromIdx = sorted.findIndex((p) => p.id === dragProductId);
    const toIdx = sorted.findIndex((p) => p.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = sorted.splice(fromIdx, 1);
    sorted.splice(toIdx, 0, moved);
    const reindexed = sorted.map((item, idx) => ({ ...item, sort_order: idx }));
    setProducts((prev) => {
      const archived = prev.filter((p) => p.is_archived);
      return [...reindexed, ...archived];
    });
    setDragProductId(null);
    setOrderDirty(true);
  };

  const saveCatalogueOrder = async () => {
    setSavingOrder(true);
    try {
      const orderedIds = filteredProducts.map((p) => p.id);
      const res = await fetchWithTimeout("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "reorder", orderedIds }),
      });
      if (res.ok) {
        setOrderDirty(false);
        setActionNotice({
          tone: "success",
          text: "Catalogue display order saved and updated on the public catalog.",
        });
        showToast("Catalogue order saved — reflected on site");
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Could not save order.", "error");
      }
    } catch {
      showToast("Network error while saving order.", "error");
    } finally {
      setSavingOrder(false);
    }
  };

  const allTagOptions = useMemo(() => {
    const names = new Set<string>(tags.map((t) => t.name));
    for (const p of products) {
      for (const t of p.tags || []) names.add(t);
    }
    for (const t of form.getValues("tags") || []) names.add(t);
    return Array.from(names);
  }, [tags, products, form]);

  const toggleSelectAll = () => {
    if (selectedIds.length === visibleProducts.length && visibleProducts.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleProducts.map((p) => p.id));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream">
            Products & Catalogue
          </h1>
          <p className="text-sm text-cream/70">
            Manage snacks, multiple photos, categories, tags, badges and manual catalogue order.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {orderDirty && (
            <button
              type="button"
              disabled={savingOrder}
              onClick={saveCatalogueOrder}
              className="bg-leaf border border-leaf-badge/70 text-cream min-h-[44px] inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-md hover:brightness-110 transition"
            >
              {savingOrder ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save Catalogue Order
            </button>
          )}
          <button
            type="button"
            onClick={openNewProduct}
            className="bg-gradient-to-r from-gold to-gold-bright text-ink min-h-[44px] inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-md hover:brightness-110 transition"
          >
            <Plus className="h-4 w-4" />
            Add New Product
          </button>
        </div>
      </div>

      {actionNotice && (
        <div
          role="status"
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm",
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
          <div className="flex items-center gap-2">
            {actionNotice.slug && (
              <a
                href={`/products/${actionNotice.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-gold/50 bg-darker/70 px-3.5 py-1 text-xs font-semibold text-gold-bright hover:bg-gold-bright hover:text-ink transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View on site
              </a>
            )}
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              aria-label="Dismiss notice"
              className="p-1 text-cream/70 hover:text-cream"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="rounded-2xl border border-gold/25 bg-cocoa-light/45 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/50" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, tags..."
              className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 pl-10 pr-3 text-base text-cream placeholder:text-cream/45 focus:border-gold focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3 text-base text-cream focus:border-gold focus:outline-none"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.is_visible === false ? "(Hidden)" : ""}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as typeof statusFilter)
            }
            className="min-h-[44px] rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3 text-base text-cream focus:border-gold focus:outline-none"
          >
            <option value="all">Active (Published & Draft)</option>
            <option value="published">Published only</option>
            <option value="draft">Drafts only</option>
            <option value="featured">Featured Carousel</option>
            <option value="archived">Archived</option>
          </select>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="min-h-[44px] rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3 text-base text-cream focus:border-gold focus:outline-none"
          >
            <option value="manual">Manual / Curated Order</option>
            <option value="newest">Newest First</option>
            <option value="name">Name (A → Z)</option>
            <option value="price-asc">Price (Low → High)</option>
            <option value="price-desc">Price (High → Low)</option>
          </select>
        </div>

        {/* Bulk Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-gold/15">
          <div className="flex items-center gap-2 text-xs text-cream/70">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-gold/25 px-2.5 py-1 text-cream/85 hover:border-gold"
            >
              {selectedIds.length > 0 && selectedIds.length === visibleProducts.length ? (
                <CheckSquare className="h-4 w-4 text-gold" />
              ) : (
                <Square className="h-4 w-4 text-cream/55" />
              )}
              {selectedIds.length > 0
                ? `${selectedIds.length} selected`
                : `Select all (${visibleProducts.length})`}
            </button>
            <span>
              {canReorderManually
                ? "Drag rows or use arrows to set public catalogue order."
                : "Clear filters & use Manual Order to reorder."}
            </span>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void runBulkAction("publish")}
                className="min-h-[36px] rounded-lg bg-leaf/25 border border-leaf/40 px-2.5 py-1 text-xs font-medium text-cream hover:bg-leaf/40"
              >
                Publish
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void runBulkAction("unpublish")}
                className="min-h-[36px] rounded-lg bg-cocoa-dark/70 border border-gold/30 px-2.5 py-1 text-xs font-medium text-cream hover:border-gold"
              >
                Unpublish
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void runBulkAction("available")}
                className="min-h-[36px] rounded-lg bg-gold/15 border border-gold/30 px-2.5 py-1 text-xs font-medium text-gold hover:bg-gold/25"
              >
                In Stock
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void runBulkAction("unavailable")}
                className="min-h-[36px] rounded-lg bg-rose/15 border border-rose/35 px-2.5 py-1 text-xs font-medium text-rose hover:bg-rose/25"
              >
                Out of Stock
              </button>
              {categories.length > 0 && (
                <div className="flex items-center gap-1">
                  <select
                    aria-label="Bulk assign category"
                    value={bulkCategoryId}
                    onChange={(e) => setBulkCategoryId(e.target.value)}
                    className="min-h-[36px] rounded-lg border border-gold/30 bg-cocoa-dark/80 px-2 text-xs text-cream"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        Add to: {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={bulkBusy || !bulkCategoryId}
                    onClick={() => void runBulkAction("assign_category")}
                    className="min-h-[36px] rounded-lg bg-gold text-cocoa-dark px-2.5 py-1 text-xs font-semibold disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
              )}
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setBulkDeleteConfirm(true)}
                className="min-h-[36px] rounded-lg bg-rose/25 border border-rose/50 px-2.5 py-1 text-xs font-semibold text-cream hover:bg-rose/40"
              >
                Delete ({selectedIds.length})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Product List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-gold/20 bg-cocoa-light/35"
            />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gold/35 bg-cocoa-light/30 p-10 text-center space-y-3">
          <p className="font-serif text-xl text-cream">No products match this view</p>
          <p className="text-sm text-cream/65">
            Try clearing your search or filters, or add a new home-baked item.
          </p>
          <button
            type="button"
            onClick={openNewProduct}
            className="bg-gradient-to-r from-gold to-gold-bright text-ink min-h-[44px] inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-md hover:brightness-110 transition"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleProducts.map((product, index) => {
            const isSelected = selectedIds.includes(product.id);
            const thumb = product.images?.[0]?.url || "/brand/logo.png";
            const catNames = (
              product.category_ids?.length
                ? product.category_ids
                : [product.category_id]
            )
              .map((id) => categoryMap.get(id)?.name)
              .filter(Boolean) as string[];

            return (
              <div
                key={product.id}
                draggable={canReorderManually}
                onDragStart={() => setDragProductId(product.id)}
                onDragOver={(e) => {
                  if (canReorderManually) e.preventDefault();
                }}
                onDrop={() => handleProductDrop(product.id)}
                className={cn(
                  "rounded-2xl border bg-cocoa-light/45 p-3.5 sm:p-4 transition",
                  isSelected ? "border-gold bg-gold/10" : "border-gold/25",
                  dragProductId === product.id && "opacity-60"
                )}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: checkbox, reorder, thumb, info */}
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex flex-col items-center gap-1 pt-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Select ${product.name}`}
                        onClick={() =>
                          setSelectedIds((prev) =>
                            prev.includes(product.id)
                              ? prev.filter((id) => id !== product.id)
                              : [...prev, product.id]
                          )
                        }
                        className="min-h-[36px] min-w-[36px] grid place-items-center rounded-lg hover:bg-cocoa-dark/50"
                      >
                        {isSelected ? (
                          <CheckSquare className="h-5 w-5 text-gold" />
                        ) : (
                          <Square className="h-5 w-5 text-cream/55" />
                        )}
                      </button>

                      {canReorderManually && (
                        <div className="flex flex-col items-center gap-0.5 text-cream/50">
                          <GripVertical className="hidden sm:block h-4 w-4 cursor-grab" />
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              aria-label="Move up"
                              disabled={index === 0}
                              onClick={() => moveProductInList(index, -1)}
                              className="p-1 rounded hover:text-gold disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Move down"
                              disabled={index === filteredProducts.length - 1}
                              onClick={() => moveProductInList(index, 1)}
                              className="p-1 rounded hover:text-gold disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-xl border border-gold/30 bg-cocoa-dark">
                      <img
                        src={thumb}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                      {product.images.length > 1 && (
                        <span className="absolute bottom-1 right-1 rounded-full bg-cocoa-dark/85 px-1.5 py-0.5 text-[10px] font-semibold text-cream">
                          {product.images.length} photos
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-serif text-lg sm:text-xl font-bold text-cream truncate">
                          {product.name}
                        </h2>
                        <span className="text-sm font-bold text-gold">
                          {isPerKgProduct(product)
                            ? `${formatINR(product.price_per_kg || product.price)} / kg`
                            : formatINR(product.price)}
                        </span>
                        {isPerKgProduct(product) && (
                          <span className="rounded-full bg-leaf/25 border border-leaf/45 px-2 py-0.5 text-[11px] font-semibold text-cream">
                            By Weight (kg)
                          </span>
                        )}
                        {product.is_published === false && (
                          <span className="rounded-full bg-cocoa-dark border border-gold/40 px-2 py-0.5 text-[11px] font-semibold text-gold">
                            Draft
                          </span>
                        )}
                        {product.is_archived && (
                          <span className="rounded-full bg-rose/25 border border-rose/40 px-2 py-0.5 text-[11px] font-semibold text-rose">
                            Archived
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-cream/65 line-clamp-1">
                        /{product.slug} · {product.short_description}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {catNames.map((cnName) => (
                          <span
                            key={cnName}
                            className="rounded-full bg-cocoa-dark/70 border border-gold/25 px-2.5 py-0.5 text-[11px] text-cream/85"
                          >
                            {cnName}
                          </span>
                        ))}
                        {product.tags?.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] text-gold"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: quick toggles & CRUD buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        void quickToggleProductField(product, {
                          is_available: !product.is_available,
                        })
                      }
                      className={cn(
                        "min-h-[38px] rounded-full border px-3 py-1 text-xs font-semibold transition",
                        product.is_available
                          ? "border-leaf/50 bg-leaf/25 text-cream"
                          : "border-rose/45 bg-rose/20 text-rose"
                      )}
                    >
                      {product.is_available ? "In Stock" : "Out of Stock"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void quickToggleProductField(product, {
                          is_featured: !product.is_featured,
                        })
                      }
                      title="Toggle Featured Landing Carousel"
                      className={cn(
                        "min-h-[38px] inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition",
                        product.is_featured
                          ? "border-gold bg-gold/20 text-gold"
                          : "border-gold/25 bg-cocoa-dark/40 text-cream/65 hover:text-cream"
                      )}
                    >
                      <Star
                        className={cn(
                          "h-3.5 w-3.5",
                          product.is_featured && "fill-gold"
                        )}
                      />
                      Featured
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void quickToggleProductField(product, {
                          toggleTag: "Bestseller",
                        })
                      }
                      className={cn(
                        "min-h-[38px] rounded-full border px-2.5 py-1 text-xs font-medium transition",
                        product.tags?.includes("Bestseller")
                          ? "border-rose bg-rose/25 text-cream"
                          : "border-gold/20 text-cream/60 hover:text-cream"
                      )}
                    >
                      Bestseller
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void quickToggleProductField(product, {
                          toggleTag: "New",
                        })
                      }
                      className={cn(
                        "min-h-[38px] inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition",
                        product.tags?.includes("New")
                          ? "border-gold bg-gold/25 text-gold"
                          : "border-gold/20 text-cream/60 hover:text-cream"
                      )}
                    >
                      <Sparkles className="h-3 w-3" />
                      New
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void quickToggleProductField(product, {
                          is_published: !(product.is_published ?? true),
                        })
                      }
                      title="Publish / Unpublish"
                      className="min-h-[38px] min-w-[38px] grid place-items-center rounded-full border border-gold/25 text-cream/80 hover:border-gold"
                    >
                      {product.is_published !== false ? (
                        <Eye className="h-4 w-4 text-leaf-light" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-gold" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={rowBusyId === product.id}
                      onClick={() => openEditProduct(product)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-gold/20 border border-gold/40 px-3.5 py-1 text-xs font-semibold text-gold hover:bg-gold hover:text-cocoa-dark transition disabled:opacity-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>

                    {product.is_published !== false && !product.is_archived && (
                      <a
                        href={`/products/${product.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View live product page"
                        aria-label={`View ${product.name} on site`}
                        className="min-h-[38px] min-w-[38px] grid place-items-center rounded-full border border-gold/25 text-cream/80 hover:border-gold hover:text-gold"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}

                    <button
                      type="button"
                      disabled={rowBusyId === product.id}
                      onClick={() => void handleDuplicate(product)}
                      title="Duplicate product"
                      aria-label={`Duplicate ${product.name}`}
                      className="min-h-[38px] min-w-[38px] grid place-items-center rounded-full border border-gold/25 text-cream/75 hover:border-gold hover:text-gold disabled:opacity-50"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    {!product.is_archived && (
                      <button
                        type="button"
                        disabled={rowBusyId === product.id}
                        onClick={() => void handleArchiveSingle(product)}
                        title="Archive product (keeps order history)"
                        aria-label={`Archive ${product.name}`}
                        className="min-h-[38px] min-w-[38px] grid place-items-center rounded-full border border-gold/25 text-cream/75 hover:border-gold disabled:opacity-50"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(product)}
                      title="Delete permanently"
                      aria-label={`Delete ${product.name}`}
                      className="min-h-[38px] min-w-[38px] grid place-items-center rounded-full border border-rose/35 text-rose hover:bg-rose/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredProducts.length > visibleProducts.length && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setPageSize((s) => s + 20)}
                className="border border-gold/35 bg-darker/60 text-cream hover:border-gold-bright min-h-[44px] rounded-full px-6 py-2 text-sm font-semibold transition"
              >
                Show More ({filteredProducts.length - visibleProducts.length} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Named Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-rose/50 bg-cocoa p-6 shadow-2xl space-y-4">
            <h2 className="font-serif text-2xl font-bold text-cream">
              Delete &ldquo;{deleteTarget.name}&rdquo;?
            </h2>
            <p className="text-sm text-cream/80">
              This will permanently remove <strong>{deleteTarget.name}</strong>, its{" "}
              {deleteTarget.images.length} uploaded image(s) from storage, and its
              category links. Past customer orders keep their item snapshots intact.
              If you prefer keeping it hidden, click Archive instead.
            </p>
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="border border-gold/35 bg-darker/60 text-cream hover:border-gold-bright min-h-[44px] rounded-full px-5 py-2 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void confirmDeleteSingle()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-rose px-5 py-2 text-sm font-semibold text-white hover:bg-rose-dark"
              >
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Yes, Delete Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal */}
      {bulkDeleteConfirm && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-rose/50 bg-cocoa p-6 shadow-2xl space-y-4">
            <h2 className="font-serif text-2xl font-bold text-cream">
              Delete {selectedIds.length} Selected Products?
            </h2>
            <p className="text-sm text-cream/80">
              This permanently removes the selected products and their uploaded images.
              Existing orders retain item name and price snapshots.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setBulkDeleteConfirm(false)}
                className="border border-gold/35 bg-darker/60 text-cream hover:border-gold-bright min-h-[44px] rounded-full px-5 py-2 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void runBulkAction("delete")}
                className="min-h-[44px] rounded-full bg-rose px-5 py-2 text-sm font-semibold text-white"
              >
                Delete All Selected
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Full-Featured Product Sheet/Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/75 sm:p-4 backdrop-blur-sm">
          <div className="relative flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-gold/40 bg-cocoa shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-gold/25 bg-cocoa-dark/80 px-5 py-4">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-cream">
                  {form.watch("id") ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="text-xs text-cream/65">
                  Every field here powers the dedicated product detail page.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {savedProductSlug && (
                  <a
                    href={`/products/${savedProductSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3.5 py-1.5 text-xs font-semibold text-gold hover:bg-gold hover:text-cocoa-dark"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    View on site
                  </a>
                )}
                <button
                  type="button"
                  aria-label="Close editor"
                  onClick={() => void closeEditor()}
                  className="min-h-[44px] min-w-[44px] grid place-items-center rounded-full border border-gold/25 text-cream/80 hover:border-gold"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Form Body */}
            <form
              id="admin-product-form"
              noValidate
              onSubmit={handleSaveSubmit}
              className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-6"
            >
              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                    Product Name *
                  </label>
                  <input
                    {...form.register("name")}
                    placeholder="e.g. Ragi & Cocoa Fudge Brownies"
                    className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream focus:border-gold focus:outline-none"
                  />
                  {form.formState.errors.name && (
                    <p className="mt-1 text-xs text-rose">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                    URL Slug *
                  </label>
                  <input
                    {...form.register("slug", {
                      onChange: () => setSlugLocked(true),
                    })}
                    placeholder="ragi-cocoa-fudge-brownies"
                    className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream focus:border-gold focus:outline-none"
                  />
                  {form.formState.errors.slug && (
                    <p className="mt-1 text-xs text-rose">
                      {form.formState.errors.slug.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                  Short Description (Card subtitle) *
                </label>
                <input
                  {...form.register("short_description")}
                  placeholder="One appetizing line shown under the product name."
                  className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream focus:border-gold focus:outline-none"
                />
                {form.formState.errors.short_description && (
                  <p className="mt-1 text-xs text-rose">
                    {form.formState.errors.short_description.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                  Full Description *
                </label>
                <textarea
                  rows={4}
                  {...form.register("description")}
                  placeholder="Full story, taste notes, texture, and wholesome ingredients..."
                  className="w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 p-3.5 text-base text-cream focus:border-gold focus:outline-none"
                />
                {form.formState.errors.description && (
                  <p className="mt-1 text-xs text-rose">
                    {form.formState.errors.description.message}
                  </p>
                )}
              </div>

              {/* Pricing Mode Toggle */}
              <div className="rounded-2xl border border-gold/30 bg-cocoa-dark/45 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-gold">
                      Pricing & Ordering Mode *
                    </span>
                    <p className="text-xs text-cream/65">
                      Choose whether customers order preset packs or enter weight in kilograms (kg).
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl border border-gold/35 bg-cocoa-dark p-1">
                    <button
                      type="button"
                      onClick={() => form.setValue("pricing_type", "fixed", { shouldDirty: true })}
                      className={cn(
                        "min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                        form.watch("pricing_type") !== "per_kg"
                          ? "bg-gold text-ink shadow"
                          : "text-cream/75 hover:text-cream"
                      )}
                    >
                      Pack / Fixed Price
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        form.setValue("pricing_type", "per_kg", { shouldDirty: true });
                        const curKg = Number(form.getValues("price_per_kg") || 0);
                        if (curKg <= 0) {
                          const base = Number(form.getValues("price") || 600);
                          form.setValue("price_per_kg", base > 0 ? base : 600);
                        }
                      }}
                      className={cn(
                        "min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                        form.watch("pricing_type") === "per_kg"
                          ? "bg-gold text-ink shadow"
                          : "text-cream/75 hover:text-cream"
                      )}
                    >
                      Sold by Weight (₹ / kg)
                    </button>
                  </div>
                </div>

                {form.watch("pricing_type") === "per_kg" && (
                  <div className="rounded-xl border border-leaf/40 bg-leaf/15 p-3 text-xs text-cream/90 space-y-1">
                    <p className="font-semibold text-gold-bright">
                      Customer Auto-Calculation Preview ({formatINR(Number(form.watch("price_per_kg") || 0))} / kg):
                    </p>
                    <p className="text-cream/80">
                      0.25 kg (250g): {formatINR(calculateKgCost(Number(form.watch("price_per_kg") || 0), 0.25))} •{" "}
                      0.5 kg (500g): {formatINR(calculateKgCost(Number(form.watch("price_per_kg") || 0), 0.5))} •{" "}
                      1 kg: {formatINR(calculateKgCost(Number(form.watch("price_per_kg") || 0), 1))} •{" "}
                      1.5 kg: {formatINR(calculateKgCost(Number(form.watch("price_per_kg") || 0), 1.5))}
                    </p>
                  </div>
                )}
              </div>

              {/* Price & Sort Order */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {form.watch("pricing_type") === "per_kg" ? (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                      Price per Kg (₹ / kg) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step="1"
                      {...form.register("price_per_kg", {
                        setValueAs: (v) =>
                          v === "" || v === null || v === undefined ? 0 : Number(v),
                        onChange: (e) => {
                          const num = Number(e.target.value);
                          if (num > 0) form.setValue("price", num);
                        },
                      })}
                      placeholder="e.g. 800"
                      className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream focus:border-gold focus:outline-none"
                    />
                    {form.formState.errors.price_per_kg && (
                      <p className="mt-1 text-xs text-rose">
                        {form.formState.errors.price_per_kg.message}
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                      Starting Price (₹) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      {...form.register("price", {
                        setValueAs: (v) =>
                          v === "" || v === null || v === undefined ? 0 : Number(v),
                      })}
                      className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream focus:border-gold focus:outline-none"
                    />
                    {form.formState.errors.price && (
                      <p className="mt-1 text-xs text-rose">
                        {form.formState.errors.price.message}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                    Display Order
                  </label>
                  <input
                    type="number"
                    {...form.register("sort_order", {
                      setValueAs: (v) =>
                        v === "" || v === null || v === undefined ? 0 : Number(v),
                    })}
                    className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream focus:border-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                    Serving Size *
                  </label>
                  <input
                    {...form.register("serving_size")}
                    placeholder="e.g. 250g (8 pieces)"
                    className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream focus:border-gold focus:outline-none"
                  />
                  {form.formState.errors.serving_size && (
                    <p className="mt-1 text-xs text-rose">
                      {form.formState.errors.serving_size.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Variants (shown for fixed-pack products; optional info for per-kg products) */}
              {form.watch("pricing_type") === "per_kg" ? (
                <div className="rounded-2xl border border-gold/25 bg-cocoa-dark/35 p-4 text-xs text-cream/75">
                  Customers can freely choose presets (0.25 kg, 0.5 kg, 1 kg, 1.5 kg, 2 kg) or enter any custom kg weight, and the website automatically computes their price from your{" "}
                  <strong className="text-gold-bright">
                    {formatINR(Number(form.watch("price_per_kg") || 0))} / kg
                  </strong>{" "}
                  rate.
                </div>
              ) : (
              <div className="rounded-2xl border border-gold/25 bg-cocoa-dark/35 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gold">
                    Size / Weight Variants
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      appendVariant({
                        label: "500g Box",
                        price: Number(form.getValues("price") || 250) * 2,
                        weight: "500g",
                      })
                    }
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-full border border-gold/35 px-3 py-1 text-xs font-semibold text-gold hover:bg-gold/15"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Variant
                  </button>
                </div>

                {variantFields.length === 0 ? (
                  <p className="text-xs text-cream/60">
                    No pack variants — base price ({formatINR(Number(form.watch("price") || 0))}) will be used.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {variantFields.map((field, idx) => (
                      <div key={field.id} className="space-y-1">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            {...form.register(`variants.${idx}.label`)}
                            placeholder="Label (e.g. 250g Pack)"
                            className="sm:col-span-5 min-h-[42px] rounded-xl border border-gold/25 bg-cocoa-dark/70 px-3 text-base text-cream"
                          />
                          <input
                            {...form.register(`variants.${idx}.weight`)}
                            placeholder="Weight (250g)"
                            className="sm:col-span-3 min-h-[42px] rounded-xl border border-gold/25 bg-cocoa-dark/70 px-3 text-base text-cream"
                          />
                          <input
                            type="number"
                            min={1}
                            {...form.register(`variants.${idx}.price`, {
                              setValueAs: (v) =>
                                v === "" || v === null || v === undefined ? 0 : Number(v),
                            })}
                            placeholder="Price ₹"
                            className="sm:col-span-3 min-h-[42px] rounded-xl border border-gold/25 bg-cocoa-dark/70 px-3 text-base text-cream"
                          />
                          <button
                            type="button"
                            onClick={() => removeVariant(idx)}
                            aria-label="Remove variant"
                            className="sm:col-span-1 min-h-[42px] grid place-items-center rounded-xl border border-rose/35 text-rose hover:bg-rose/20"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        {(form.formState.errors.variants?.[idx]?.label ||
                          form.formState.errors.variants?.[idx]?.price) && (
                          <p className="text-xs text-rose">
                            {form.formState.errors.variants?.[idx]?.label?.message ||
                              form.formState.errors.variants?.[idx]?.price?.message}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              )}

              {/* Categories & Tags */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-gold/25 bg-cocoa-dark/35 p-4 space-y-2.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-gold">
                    Categories / Filters (Multi-select) *
                  </span>
                  <Controller
                    control={form.control}
                    name="category_ids"
                    render={({ field }) => (
                      <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => {
                          const checked = field.value.includes(cat.id);
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                const next = checked
                                  ? field.value.filter((id) => id !== cat.id)
                                  : [...field.value, cat.id];
                                field.onChange(next);
                                form.setValue("category_id", next[0] || "", {
                                  shouldValidate: true,
                                });
                              }}
                              className={cn(
                                "min-h-[38px] rounded-full border px-3 py-1 text-xs font-semibold transition",
                                checked
                                  ? "border-gold bg-gold text-cocoa-dark"
                                  : "border-gold/30 bg-cocoa-dark/60 text-cream/80 hover:border-gold"
                              )}
                            >
                              {cat.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  />
                  {form.formState.errors.category_ids && (
                    <p className="text-xs text-rose">
                      {form.formState.errors.category_ids.message}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-gold/25 bg-cocoa-dark/35 p-4 space-y-2.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-gold">
                    Tags & Badges
                  </span>
                  <Controller
                    control={form.control}
                    name="tags"
                    render={({ field }) => (
                      <div className="flex flex-wrap gap-2">
                        {allTagOptions.map((tagName) => {
                          const active = field.value.includes(tagName);
                          return (
                            <button
                              key={tagName}
                              type="button"
                              onClick={() =>
                                field.onChange(
                                  active
                                    ? field.value.filter((t) => t !== tagName)
                                    : [...field.value, tagName]
                                )
                              }
                              className={cn(
                                "min-h-[38px] rounded-full border px-3 py-1 text-xs font-semibold transition",
                                active
                                  ? "border-leaf bg-leaf/35 text-cream"
                                  : "border-gold/25 bg-cocoa-dark/60 text-cream/75 hover:border-gold"
                              )}
                            >
                              {tagName}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  />
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={customTagInput}
                      onChange={(e) => setCustomTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleAddCustomTag();
                        }
                      }}
                      placeholder="Add custom tag..."
                      className="min-h-[40px] flex-1 rounded-xl border border-gold/25 bg-cocoa-dark/70 px-3 text-base text-cream"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddCustomTag()}
                      className="min-h-[40px] rounded-xl bg-gold/20 border border-gold/40 px-3 text-xs font-semibold text-gold hover:bg-gold hover:text-cocoa-dark"
                    >
                      Add Tag
                    </button>
                  </div>
                </div>
              </div>

              {/* Detail Tabs Content */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                    Ingredients *
                  </label>
                  <textarea
                    rows={3}
                    {...form.register("ingredients")}
                    className="w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 p-3 text-base text-cream focus:border-gold focus:outline-none"
                  />
                  {form.formState.errors.ingredients && (
                    <p className="mt-1 text-xs text-rose">
                      {form.formState.errors.ingredients.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                    Allergen Information *
                  </label>
                  <textarea
                    rows={3}
                    {...form.register("allergens")}
                    className="w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 p-3 text-base text-cream focus:border-gold focus:outline-none"
                  />
                  {form.formState.errors.allergens && (
                    <p className="mt-1 text-xs text-rose">
                      {form.formState.errors.allergens.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                    Shelf Life & Storage *
                  </label>
                  <textarea
                    rows={2}
                    {...form.register("shelf_life")}
                    className="w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 p-3 text-base text-cream focus:border-gold focus:outline-none"
                  />
                  {form.formState.errors.shelf_life && (
                    <p className="mt-1 text-xs text-rose">
                      {form.formState.errors.shelf_life.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                    How It&apos;s Made
                  </label>
                  <textarea
                    rows={2}
                    {...form.register("how_its_made")}
                    placeholder="Small-batch slow roasted & stone-ground..."
                    className="w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 p-3 text-base text-cream focus:border-gold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gold mb-1.5">
                  Customisation Notes
                </label>
                <input
                  {...form.register("customisation_notes")}
                  placeholder="Eggless cake messages, gift hampers, less sweet on request..."
                  className="min-h-[44px] w-full rounded-xl border border-gold/30 bg-cocoa-dark/70 px-3.5 text-base text-cream focus:border-gold focus:outline-none"
                />
              </div>

              {/* Multi-image Manager */}
              <div className="rounded-2xl border border-gold/30 bg-cocoa-dark/45 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-gold">
                      Product Photos ({imageFields.length})
                    </span>
                    <span className="text-xs text-cream/60">
                      First image is the main card photo. JPG, PNG, WebP or AVIF (max 5 MB, compressed to WebP).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-gradient-to-r from-gold to-gold-bright text-ink min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold shadow hover:brightness-110 transition"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Choose Photos
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    className="hidden"
                    onChange={(e) => void handleImageFiles(e.target.files)}
                  />
                </div>

                {/* Dropzone */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    void handleImageFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-2xl border-2 border-dashed border-gold/35 bg-cocoa-light/25 p-5 text-center transition hover:border-gold"
                >
                  <Upload className="mx-auto h-6 w-6 text-gold mb-1.5" />
                  <p className="text-sm text-cream/85">
                    Drag & drop product photos here, or tap to pick from gallery / camera
                  </p>
                  {uploadingPct !== null && (
                    <div className="mx-auto mt-3 max-w-xs space-y-1">
                      <div className="h-2 overflow-hidden rounded-full bg-cocoa-dark">
                        <div
                          className="h-full bg-gold transition-all"
                          style={{ width: `${uploadingPct}%` }}
                        />
                      </div>
                      <p className="text-xs text-gold">Uploading {uploadingPct}%…</p>
                    </div>
                  )}
                  {uploadError && (
                    <p className="mt-2 text-xs text-rose font-medium">{uploadError}</p>
                  )}
                </div>

                {/* Image List */}
                {imageFields.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {imageFields.map((imgField, idx) => (
                      <div
                        key={imgField.id}
                        draggable
                        onDragStart={() => setDragImgIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragImgIdx !== null && dragImgIdx !== idx) {
                            moveImage(dragImgIdx, idx);
                          }
                          setDragImgIdx(null);
                        }}
                        className={cn(
                          "flex gap-3 rounded-2xl border p-2.5 bg-cocoa-light/40",
                          idx === 0 ? "border-gold" : "border-gold/25"
                        )}
                      >
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gold/30 bg-cocoa-dark">
                          <img
                            src={form.watch(`images.${idx}.url`)}
                            alt={form.watch(`images.${idx}.alt`) || "Preview"}
                            className="h-full w-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute top-1 left-1 rounded bg-gold px-1.5 py-0.5 text-[10px] font-bold text-cocoa-dark">
                              MAIN
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <input
                            {...form.register(`images.${idx}.alt`)}
                            placeholder="Alt description for accessibility"
                            className="min-h-[38px] w-full rounded-lg border border-gold/25 bg-cocoa-dark/70 px-2.5 text-sm text-cream"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => moveImage(idx, 0)}
                                className="rounded-lg border border-gold/35 bg-gold/15 px-2 py-1 text-[11px] font-semibold text-gold hover:bg-gold hover:text-cocoa-dark"
                              >
                                Set Main
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveImage(idx, idx - 1)}
                              aria-label="Move image up"
                              className="rounded-lg border border-gold/25 p-1.5 text-cream/75 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === imageFields.length - 1}
                              onClick={() => moveImage(idx, idx + 1)}
                              aria-label="Move image down"
                              className="rounded-lg border border-gold/25 p-1.5 text-cream/75 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRemoveImage(idx)}
                              aria-label="Delete image"
                              className="ml-auto rounded-lg border border-rose/35 p-1.5 text-rose hover:bg-rose/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Visibility & SEO */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-gold/25 bg-cocoa-dark/35 p-4">
                <div className="space-y-3">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-gold">
                    Status Flags
                  </span>
                  <label className="flex items-center gap-3 text-sm text-cream cursor-pointer">
                    <input
                      type="checkbox"
                      {...form.register("is_published")}
                      className="h-4 w-4 accent-gold"
                    />
                    <span>Published (visible to customers on the live site)</span>
                  </label>
                  <label className="flex items-center gap-3 text-sm text-cream cursor-pointer">
                    <input
                      type="checkbox"
                      {...form.register("is_available")}
                      className="h-4 w-4 accent-gold"
                    />
                    <span>Available for order requests</span>
                  </label>
                  <label className="flex items-center gap-3 text-sm text-cream cursor-pointer">
                    <input
                      type="checkbox"
                      {...form.register("is_featured")}
                      className="h-4 w-4 accent-gold"
                    />
                    <span>Show in Landing Featured Carousel</span>
                  </label>
                </div>

                <div className="space-y-3">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-gold">
                    Optional SEO Metadata
                  </span>
                  <input
                    {...form.register("seo_title")}
                    placeholder="SEO Title (defaults to product name)"
                    className="min-h-[42px] w-full rounded-xl border border-gold/25 bg-cocoa-dark/70 px-3 text-base text-cream"
                  />
                  <textarea
                    rows={2}
                    {...form.register("seo_description")}
                    placeholder="SEO Meta Description"
                    className="w-full rounded-xl border border-gold/25 bg-cocoa-dark/70 p-2.5 text-base text-cream"
                  />
                </div>
              </div>
            </form>

            {/* Sticky Modal Footer */}
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 border-t border-rose/60 bg-rose-dark/90 px-5 py-2.5 text-xs font-medium text-white"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="flex-1">{formError}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gold/25 bg-cocoa-dark/90 px-5 py-3.5">
              <button
                type="button"
                onClick={() => void closeEditor()}
                className="border border-gold/35 bg-darker/60 text-cream hover:border-gold-bright min-h-[44px] rounded-full px-5 py-2 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="admin-product-form"
                disabled={form.formState.isSubmitting || uploadingPct !== null}
                className="bg-gradient-to-r from-gold to-gold-bright text-ink min-h-[44px] inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-md hover:brightness-110 disabled:opacity-60 transition"
              >
                {form.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                {form.formState.isSubmitting ? "Saving…" : "Save Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
