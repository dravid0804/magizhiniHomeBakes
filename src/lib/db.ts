import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import type {
  Category,
  Order,
  OrderStatus,
  Product,
  ProductImage,
  Review,
  ReviewStatus,
  SiteStats,
  TagFilter,
} from "@/types";
import {
  SEED_CATEGORIES,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_STATS,
  SEED_TAGS,
} from "@/lib/seed-defaults";
import {
  createSupabasePublicClient,
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  PER_KG_VARIANT_MARKER,
  generateOrderCode,
  getPricePerKg,
  isPerKgProduct,
  slugify,
} from "@/lib/utils";

interface ProductCategoryLink {
  product_id: string;
  category_id: string;
  sort_order: number;
}

interface LocalDatabase {
  categories: Category[];
  tags: TagFilter[];
  products: Product[];
  product_categories: ProductCategoryLink[];
  reviews: Review[];
  orders: Order[];
  site_stats: SiteStats;
}

const LOCAL_DB_PATH = path.join(process.cwd(), "data", "local-db.json");

async function readLocalDb(): Promise<LocalDatabase> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    const categories = parsed.categories ?? SEED_CATEGORIES;
    const products = parsed.products ?? SEED_PRODUCTS;
    const links =
      parsed.product_categories ??
      products
        .filter((p) => Boolean(p.category_id))
        .map((p) => ({
          product_id: p.id,
          category_id: p.category_id,
          sort_order: 0,
        }));
    return {
      categories,
      tags: parsed.tags ?? SEED_TAGS,
      products,
      product_categories: links,
      reviews: parsed.reviews ?? SEED_REVIEWS,
      orders: parsed.orders ?? SEED_ORDERS,
      site_stats: { ...SEED_STATS, ...(parsed.site_stats ?? {}) },
    };
  } catch {
    const initial: LocalDatabase = {
      categories: SEED_CATEGORIES,
      tags: SEED_TAGS,
      products: SEED_PRODUCTS.map((p, idx) => ({
        ...p,
        is_published: true,
        is_archived: false,
        sort_order: idx,
        category_ids: p.category_id ? [p.category_id] : [],
      })),
      product_categories: SEED_PRODUCTS.filter((p) => Boolean(p.category_id)).map(
        (p) => ({
          product_id: p.id,
          category_id: p.category_id,
          sort_order: 0,
        })
      ),
      reviews: SEED_REVIEWS,
      orders: SEED_ORDERS,
      site_stats: SEED_STATS,
    };
    await writeLocalDb(initial);
    return initial;
  }
}

async function writeLocalDb(data: LocalDatabase): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function hydrateProducts(
  products: Product[],
  categories: Category[],
  images: ProductImage[],
  links: ProductCategoryLink[]
): Product[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const imgMap = new Map<string, ProductImage[]>();
  for (const img of images) {
    const arr = imgMap.get(img.product_id) ?? [];
    arr.push(img);
    imgMap.set(img.product_id, arr);
  }
  const linkMap = new Map<string, string[]>();
  for (const l of [...links].sort((a, b) => a.sort_order - b.sort_order)) {
    const arr = linkMap.get(l.product_id) ?? [];
    if (!arr.includes(l.category_id)) arr.push(l.category_id);
    linkMap.set(l.product_id, arr);
  }

  return products
    .map((p, idx) => {
      const linkedIds = linkMap.get(p.id) ?? [];
      const mergedIds =
        linkedIds.length > 0
          ? linkedIds
          : p.category_ids?.length
          ? p.category_ids
          : p.category_id
          ? [p.category_id]
          : [];
      const cats = mergedIds
        .map((cid) => catMap.get(cid))
        .filter((c): c is Category => Boolean(c));
      const primaryCat = cats[0] ?? catMap.get(p.category_id);

      const rawVariants = Array.isArray(p.variants) ? p.variants : [];
      const perKg = isPerKgProduct({
        pricing_type: p.pricing_type,
        price_per_kg: p.price_per_kg,
        variants: rawVariants,
      });
      const resolvedPerKgRate = perKg
        ? getPricePerKg({
            pricing_type: p.pricing_type,
            price_per_kg: p.price_per_kg,
            price: Number(p.price),
            variants: rawVariants,
          })
        : null;
      const cleanVariants = rawVariants.filter(
        (v) => v.weight !== PER_KG_VARIANT_MARKER
      );

      return {
        ...p,
        price: Number(p.price),
        pricing_type: perKg ? ("per_kg" as const) : ("fixed" as const),
        price_per_kg: resolvedPerKgRate,
        rating_avg: Number(p.rating_avg || 5),
        variants: cleanVariants,
        tags: Array.isArray(p.tags) ? p.tags : [],
        is_published: p.is_published ?? true,
        is_archived: p.is_archived ?? false,
        sort_order: typeof p.sort_order === "number" ? p.sort_order : idx,
        seo_title: p.seo_title ?? "",
        seo_description: p.seo_description ?? "",
        category_id: primaryCat?.id || p.category_id || "",
        category: primaryCat,
        category_ids: mergedIds,
        categories: cats,
        images: (imgMap.get(p.id) ?? p.images ?? []).sort(
          (a, b) => a.sort_order - b.sort_order
        ),
      };
    })
    .sort((a, b) => {
      const sa = a.sort_order ?? 0;
      const sb = b.sort_order ?? 0;
      if (sa !== sb) return sa - sb;
      return b.created_at.localeCompare(a.created_at);
    });
}

// Delete uploaded image files from Supabase Storage or public/uploads/ (preserves seeded /images/products/*)
export async function cleanupStorageImages(urls: string[]): Promise<void> {
  for (const url of urls) {
    if (!url) continue;
    if (url.startsWith("/api/uploads/") || url.startsWith("/uploads/")) {
      const relName = url
        .replace(/^\/api\/uploads\//, "")
        .replace(/^\/uploads\//, "");
      const safeName = path.basename(relName);
      const filePath = path.join(process.cwd(), "public", "uploads", safeName);
      await fs.unlink(filePath).catch(() => {});
    } else if (
      isSupabaseConfigured() &&
      url.includes("/storage/v1/object/public/product-images/")
    ) {
      const objectPath = url.split(
        "/storage/v1/object/public/product-images/"
      )[1];
      if (objectPath) {
        try {
          const admin = createSupabaseAdminClient();
          await admin.storage
            .from("product-images")
            .remove([decodeURIComponent(objectPath)]);
        } catch {
          // Non-fatal cleanup
        }
      }
    }
  }
}

const fetchPublicCategoriesCached = unstable_cache(
  async (): Promise<Category[]> => {
    const client = createSupabasePublicClient();
    const { data, error } = await client
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error || !data) return SEED_CATEGORIES;
    return (data as Category[]).filter((c) => c.is_visible !== false);
  },
  ["public-categories"],
  { revalidate: 300, tags: ["storefront"] }
);

export const getCategories = cache(async (options?: {
  includeHidden?: boolean;
}): Promise<Category[]> => {
  const includeHidden = options?.includeHidden ?? false;

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    return [...db.categories]
      .filter((c) => (includeHidden ? true : c.is_visible !== false))
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  if (!includeHidden) {
    return fetchPublicCategoriesCached();
  }

  const client = createSupabaseAdminClient();
  const { data, error } = await client
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error || !data) return SEED_CATEGORIES;
  return data as Category[];
});

const fetchPublicTagsCached = unstable_cache(
  async (): Promise<TagFilter[]> => {
    const client = createSupabasePublicClient();
    const { data, error } = await client
      .from("tags")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error || !data) return SEED_TAGS;
    return (data as TagFilter[]).filter((t) => t.is_visible !== false);
  },
  ["public-tags"],
  { revalidate: 300, tags: ["storefront"] }
);

export const getTags = cache(async (options?: {
  includeHidden?: boolean;
}): Promise<TagFilter[]> => {
  const includeHidden = options?.includeHidden ?? false;

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    return [...db.tags]
      .filter((t) => (includeHidden ? true : t.is_visible !== false))
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  if (!includeHidden) {
    return fetchPublicTagsCached();
  }

  const client = createSupabaseAdminClient();
  const { data, error } = await client
    .from("tags")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error || !data) return SEED_TAGS;
  return data as TagFilter[];
});

const fetchPublicProductsCached = unstable_cache(
  async (): Promise<Product[]> => {
    const client = createSupabasePublicClient();
    const [
      { data: products },
      { data: categories },
      { data: images },
      linksRes,
    ] = await Promise.all([
      client.from("products").select("*").eq("is_available", true),
      client.from("categories").select("*").order("sort_order"),
      client.from("product_images").select("*").order("sort_order"),
      client.from("product_categories").select("*").order("sort_order"),
    ]);

    if (!products) return [];
    const hydrated = hydrateProducts(
      products as Product[],
      (categories as Category[]) ?? [],
      (images as ProductImage[]) ?? [],
      (linksRes.data as ProductCategoryLink[]) ?? []
    );

    return hydrated
      .filter((p) => p.is_published !== false)
      .filter((p) => !p.is_archived);
  },
  ["public-products"],
  { revalidate: 300, tags: ["storefront"] }
);

export async function getProducts(options?: {
  includeUnavailable?: boolean;
  includeUnpublished?: boolean;
  includeArchived?: boolean;
  featuredOnly?: boolean;
}): Promise<Product[]> {
  const includeUnavailable = options?.includeUnavailable ?? false;
  const includeUnpublished = options?.includeUnpublished ?? false;
  const includeArchived = options?.includeArchived ?? false;
  const featuredOnly = options?.featuredOnly ?? false;

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const hydrated = hydrateProducts(
      db.products,
      db.categories,
      [],
      db.product_categories
    );
    return hydrated
      .filter((p) => (includeUnavailable ? true : p.is_available))
      .filter((p) => (includeUnpublished ? true : p.is_published !== false))
      .filter((p) => (includeArchived ? true : !p.is_archived))
      .filter((p) => (featuredOnly ? p.is_featured : true));
  }

  const useAdmin = includeUnavailable || includeUnpublished || includeArchived;
  if (!useAdmin) {
    const allPublic = await fetchPublicProductsCached();
    return featuredOnly ? allPublic.filter((p) => p.is_featured) : allPublic;
  }

  const client = createSupabaseAdminClient();
  let query = client.from("products").select("*");
  if (!includeUnavailable) query = query.eq("is_available", true);
  if (featuredOnly) query = query.eq("is_featured", true);

  const [
    { data: products },
    { data: categories },
    { data: images },
    linksRes,
  ] = await Promise.all([
    query,
    client.from("categories").select("*").order("sort_order"),
    client.from("product_images").select("*").order("sort_order"),
    client.from("product_categories").select("*").order("sort_order"),
  ]);

  if (!products) return [];
  const hydrated = hydrateProducts(
    products as Product[],
    (categories as Category[]) ?? [],
    (images as ProductImage[]) ?? [],
    (linksRes.data as ProductCategoryLink[]) ?? []
  );

  return hydrated
    .filter((p) => (includeUnpublished ? true : p.is_published !== false))
    .filter((p) => (includeArchived ? true : !p.is_archived));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const all = await getProducts({
    includeUnavailable: false,
    includeUnpublished: false,
    includeArchived: false,
  });
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getRelatedProducts(
  product: Product,
  limit = 4
): Promise<Product[]> {
  const all = await getProducts();
  const myCats = new Set(
    product.category_ids?.length ? product.category_ids : [product.category_id]
  );
  const sameCategory = all.filter((p) => {
    if (p.id === product.id) return false;
    const pCats = p.category_ids?.length ? p.category_ids : [p.category_id];
    return pCats.some((id) => myCats.has(id));
  });
  const others = all.filter(
    (p) => p.id !== product.id && !sameCategory.includes(p)
  );
  return [...sameCategory, ...others].slice(0, limit);
}

const fetchPublicApprovedReviewsCached = unstable_cache(
  async (): Promise<Review[]> => {
    const supabase = createSupabasePublicClient();
    const [{ data: reviews }, { data: products }] = await Promise.all([
      supabase
        .from("reviews")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false }),
      supabase.from("products").select("id, name"),
    ]);
    if (!reviews) return SEED_REVIEWS;
    const prodMap = new Map(
      ((products as Array<{ id: string; name: string }>) ?? []).map((p) => [
        p.id,
        p.name,
      ])
    );
    return (reviews as Review[]).map((r) => ({
      ...r,
      product_name: r.product_id ? prodMap.get(r.product_id) : undefined,
    }));
  },
  ["public-reviews"],
  { revalidate: 300, tags: ["storefront"] }
);

export const getApprovedReviews = cache(async (): Promise<Review[]> => {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const prodMap = new Map(db.products.map((p) => [p.id, p.name]));
    return db.reviews
      .filter((r) => r.status === "approved")
      .map((r) => ({
        ...r,
        product_name: r.product_id ? prodMap.get(r.product_id) : r.product_name,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  return fetchPublicApprovedReviewsCached();
});

export async function getAllReviews(): Promise<Review[]> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const prodMap = new Map(db.products.map((p) => [p.id, p.name]));
    return db.reviews
      .map((r) => ({
        ...r,
        product_name: r.product_id ? prodMap.get(r.product_id) : r.product_name,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const admin = createSupabaseAdminClient();
  const [{ data: reviews }, { data: products }] = await Promise.all([
    admin.from("reviews").select("*").order("created_at", { ascending: false }),
    admin.from("products").select("id, name"),
  ]);
  const prodMap = new Map(
    ((products as Array<{ id: string; name: string }>) ?? []).map((p) => [
      p.id,
      p.name,
    ])
  );
  return ((reviews as Review[]) ?? []).map((r) => ({
    ...r,
    product_name: r.product_id ? prodMap.get(r.product_id) : undefined,
  }));
}

const fetchPublicSiteStatsCached = unstable_cache(
  async (): Promise<SiteStats> => {
    const supabase = createSupabasePublicClient();
    const { data } = await supabase.from("site_stats").select("key, value");
    if (!data || data.length === 0) return SEED_STATS;
    const map = new Map(
      (data as Array<{ key: string; value: string }>).map((row) => [
        row.key,
        row.value,
      ])
    );
    return {
      happy_customers: Number(
        map.get("happy_customers") ?? SEED_STATS.happy_customers
      ),
      orders_delivered: Number(
        map.get("orders_delivered") ?? SEED_STATS.orders_delivered
      ),
      flavours_created: Number(
        map.get("flavours_created") ?? SEED_STATS.flavours_created
      ),
      years_baking: Number(map.get("years_baking") ?? SEED_STATS.years_baking),
      awards_note: map.get("awards_note") ?? SEED_STATS.awards_note,
      contact_note: map.get("contact_note") ?? SEED_STATS.contact_note,
      hide_empty_categories: map.get("hide_empty_categories") === "true",
    };
  },
  ["public-stats"],
  { revalidate: 300, tags: ["storefront"] }
);

export const getSiteStats = cache(async (): Promise<SiteStats> => {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    return db.site_stats;
  }
  return fetchPublicSiteStatsCached();
});

export async function createOrder(
  payload: Omit<Order, "id" | "order_code" | "status" | "created_at">
): Promise<Order> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const order: Order = {
      id: crypto.randomUUID(),
      order_code: generateOrderCode(db.orders.length + 1),
      ...payload,
      status: "new",
      created_at: new Date().toISOString(),
    };
    db.orders.unshift(order);
    await writeLocalDb(db);
    return order;
  }

  const supabase = await createSupabaseServerClient();
  const order_code = generateOrderCode();
  const { data, error } = await supabase
    .from("orders")
    .insert({
      order_code,
      customer_name: payload.customer_name,
      phone: payload.phone,
      email: payload.email,
      address: payload.address,
      delivery_type: payload.delivery_type,
      preferred_date: payload.preferred_date,
      preferred_slot: payload.preferred_slot,
      notes: payload.notes ?? "",
      items: payload.items,
      total: payload.total,
      status: "new",
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to save order request.");
  }
  return data as Order;
}

export async function createPendingReview(input: {
  name: string;
  rating: number;
  comment: string;
  product_id: string | null;
}): Promise<Review> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const prod = input.product_id
      ? db.products.find((p) => p.id === input.product_id)
      : undefined;
    const review: Review = {
      id: crypto.randomUUID(),
      name: input.name,
      rating: input.rating,
      comment: input.comment,
      product_id: input.product_id,
      product_name: prod?.name,
      status: "pending",
      created_at: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    await writeLocalDb(db);
    return review;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reviews")
    .insert({
      name: input.name,
      rating: input.rating,
      comment: input.comment,
      product_id: input.product_id || null,
      status: "pending",
    })
    .select("*")
    .single();
  if (error || !data) {
    throw new Error(error?.message || "Could not submit review.");
  }
  return data as Review;
}

// ---------- Admin Mutations (Orders, Products, Categories, Tags, Reviews, Stats) ----------

export async function getAdminOrders(): Promise<Order[]> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    return [...db.orders].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    );
  }
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Order[]) ?? [];
}

export async function updateOrderAdmin(
  id: string,
  updates: { status?: OrderStatus; admin_notes?: string }
): Promise<Order> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const idx = db.orders.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error("Order not found.");
    db.orders[idx] = { ...db.orders[idx], ...updates };
    await writeLocalDb(db);
    return db.orders[idx];
  }
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("orders")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message || "Failed to update order.");
  return data as Order;
}

export async function upsertProductAdmin(
  input: Omit<Product, "id" | "created_at" | "rating_avg" | "images"> & {
    id?: string;
    images: Array<{ id?: string; url: string; alt: string; sort_order: number }>;
  }
): Promise<Product> {
  const categoryIds = Array.from(
    new Set([
      ...(input.category_ids ?? []),
      ...(input.category_id ? [input.category_id] : []),
    ])
  ).filter(Boolean);
  const primaryCategoryId = categoryIds[0] || input.category_id;

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const productId = input.id || crypto.randomUUID();
    const existingIdx = db.products.findIndex((p) => p.id === productId);

    // Ensure unique slug
    const baseSlug = slugify(input.slug || input.name) || "bake";
    let finalSlug = baseSlug;
    let suffix = 2;
    while (
      db.products.some((p) => p.slug === finalSlug && p.id !== productId)
    ) {
      finalSlug = `${baseSlug}-${suffix++}`;
    }

    // Remove deleted images from local storage
    if (existingIdx >= 0) {
      const nextUrls = new Set(input.images.map((i) => i.url));
      const removedUrls = (db.products[existingIdx].images ?? [])
        .map((i) => i.url)
        .filter((u) => !nextUrls.has(u));
      await cleanupStorageImages(removedUrls);
    }

    const images: ProductImage[] = input.images.map((img, i) => ({
      id: img.id || crypto.randomUUID(),
      product_id: productId,
      url: img.url,
      alt: img.alt || input.name,
      sort_order: i,
    }));

    const isPerKg = input.pricing_type === "per_kg" && Number(input.price_per_kg) > 0;
    const effectivePricePerKg = isPerKg ? Number(input.price_per_kg) : null;
    const effectiveBasePrice = isPerKg
      ? effectivePricePerKg!
      : input.price;

    const record: Product = {
      id: productId,
      slug: finalSlug,
      name: input.name,
      short_description: input.short_description,
      description: input.description,
      price: effectiveBasePrice,
      pricing_type: isPerKg ? "per_kg" : "fixed",
      price_per_kg: effectivePricePerKg,
      variants: input.variants.filter((v) => v.weight !== PER_KG_VARIANT_MARKER),
      category_id: primaryCategoryId,
      category_ids: categoryIds,
      tags: input.tags,
      ingredients: input.ingredients,
      allergens: input.allergens,
      shelf_life: input.shelf_life,
      serving_size: input.serving_size,
      how_its_made: input.how_its_made,
      customisation_notes: input.customisation_notes,
      rating_avg: existingIdx >= 0 ? db.products[existingIdx].rating_avg : 5.0,
      review_count: existingIdx >= 0 ? db.products[existingIdx].review_count : 0,
      is_featured: input.is_featured,
      is_available: input.is_available,
      is_published: input.is_published ?? true,
      is_archived: input.is_archived ?? false,
      sort_order:
        typeof input.sort_order === "number"
          ? input.sort_order
          : existingIdx >= 0
          ? db.products[existingIdx].sort_order ?? 0
          : db.products.length,
      seo_title: input.seo_title ?? "",
      seo_description: input.seo_description ?? "",
      is_placeholder_image: false,
      created_at:
        existingIdx >= 0
          ? db.products[existingIdx].created_at
          : new Date().toISOString(),
      images,
    };

    if (existingIdx >= 0) {
      db.products[existingIdx] = record;
    } else {
      db.products.unshift(record);
    }

    db.product_categories = [
      ...db.product_categories.filter((l) => l.product_id !== productId),
      ...categoryIds.map((cid, i) => ({
        product_id: productId,
        category_id: cid,
        sort_order: i,
      })),
    ];

    // Ensure custom tags exist in tags table
    for (const tName of input.tags) {
      const tSlug = slugify(tName);
      if (tSlug && !db.tags.some((t) => t.slug === tSlug || t.name === tName)) {
        db.tags.push({
          id: crypto.randomUUID(),
          name: tName,
          slug: tSlug,
          color: "#C98D3C",
          is_visible: true,
          sort_order: db.tags.length + 1,
        });
      }
    }

    await writeLocalDb(db);
    return hydrateProducts(
      [record],
      db.categories,
      [],
      db.product_categories
    )[0];
  }

  const isPerKg = input.pricing_type === "per_kg" && Number(input.price_per_kg) > 0;
  const effectivePricePerKg = isPerKg ? Number(input.price_per_kg) : null;
  const cleanVariants = input.variants.filter(
    (v) => v.weight !== PER_KG_VARIANT_MARKER
  );
  const effectiveBasePrice = isPerKg ? effectivePricePerKg! : input.price;

  const admin = createSupabaseAdminClient();
  const basePayload = {
    slug: slugify(input.slug || input.name),
    name: input.name,
    short_description: input.short_description,
    description: input.description,
    price: effectiveBasePrice,
    variants: cleanVariants,
    category_id: primaryCategoryId || null,
    tags: input.tags,
    ingredients: input.ingredients,
    allergens: input.allergens,
    shelf_life: input.shelf_life,
    serving_size: input.serving_size,
    how_its_made: input.how_its_made ?? "",
    customisation_notes: input.customisation_notes ?? "",
    is_featured: input.is_featured,
    is_available: input.is_available,
    is_placeholder_image: false,
  };
  // Pre-004 fallback payload keeps per-kg rate inside variants marker if 004_kg_pricing.sql is not yet applied
  const pre004Payload = isPerKg
    ? {
        ...basePayload,
        variants: [
          ...cleanVariants,
          { label: "1 kg", price: effectivePricePerKg!, weight: PER_KG_VARIANT_MARKER },
        ],
      }
    : basePayload;
  const payload = {
    ...basePayload,
    pricing_type: isPerKg ? "per_kg" : "fixed",
    price_per_kg: effectivePricePerKg,
    is_published: input.is_published ?? true,
    is_archived: input.is_archived ?? false,
    sort_order: input.sort_order ?? 0,
    seo_title: input.seo_title ?? "",
    seo_description: input.seo_description ?? "",
  };

  let productId = input.id;
  if (productId) {
    const { data: oldImgs } = await admin
      .from("product_images")
      .select("url")
      .eq("product_id", productId);
    const nextUrls = new Set(input.images.map((i) => i.url));
    const removed = ((oldImgs as Array<{ url: string }>) ?? [])
      .map((i) => i.url)
      .filter((u) => !nextUrls.has(u));
    await cleanupStorageImages(removed);

    let { error } = await admin
      .from("products")
      .update(payload)
      .eq("id", productId);
    if (error && /column .* does not exist|schema cache/i.test(error.message)) {
      ({ error } = await admin
        .from("products")
        .update(pre004Payload)
        .eq("id", productId));
    }
    if (error) throw new Error(error.message);
    await admin.from("product_images").delete().eq("product_id", productId);
  } else {
    let { data, error } = await admin
      .from("products")
      .insert(payload)
      .select("id")
      .single();
    if (error && /column .* does not exist|schema cache/i.test(error.message)) {
      ({ data, error } = await admin
        .from("products")
        .insert(pre004Payload)
        .select("id")
        .single());
    }
    if (error || !data) throw new Error(error?.message || "Insert failed.");
    productId = data.id;
  }

  if (input.images.length > 0) {
    const { error: imgErr } = await admin.from("product_images").insert(
      input.images.map((img, i) => ({
        product_id: productId,
        url: img.url,
        alt: img.alt || input.name,
        sort_order: i,
      }))
    );
    if (imgErr) throw new Error(imgErr.message);
  }

  // Sync product_categories (tolerate pre-003 databases where table does not exist yet)
  const { error: delLinkErr } = await admin
    .from("product_categories")
    .delete()
    .eq("product_id", productId);
  if (!delLinkErr && categoryIds.length > 0) {
    await admin.from("product_categories").insert(
      categoryIds.map((cid, i) => ({
        product_id: productId,
        category_id: cid,
        sort_order: i,
      }))
    );
  }

  // Sync any custom tags into tags table (ignore if pre-003 table missing)
  if (input.tags.length > 0) {
    for (const tagName of input.tags) {
      const tSlug = slugify(tagName);
      if (tSlug) {
        const { error: tagErr } = await admin
          .from("tags")
          .upsert(
            { name: tagName, slug: tSlug, is_visible: true },
            { onConflict: "slug", ignoreDuplicates: true }
          );
        if (tagErr && /does not exist|schema cache/i.test(tagErr.message)) break;
      }
    }
  }

  const all = await getProducts({
    includeUnavailable: true,
    includeUnpublished: true,
    includeArchived: true,
  });
  const saved = all.find((p) => p.id === productId);
  if (!saved) throw new Error("Saved product could not be reloaded.");
  return saved;
}

export async function deleteProductAdmin(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const target = db.products.find((p) => p.id === id);
    if (target) {
      await cleanupStorageImages((target.images ?? []).map((i) => i.url));
    }
    db.products = db.products.filter((p) => p.id !== id);
    db.product_categories = db.product_categories.filter(
      (l) => l.product_id !== id
    );
    await writeLocalDb(db);
    return;
  }

  const admin = createSupabaseAdminClient();
  const { data: imgs } = await admin
    .from("product_images")
    .select("url")
    .eq("product_id", id);
  await cleanupStorageImages(
    ((imgs as Array<{ url: string }>) ?? []).map((i) => i.url)
  );

  const { error } = await admin.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function duplicateProductAdmin(id: string): Promise<Product> {
  const all = await getProducts({
    includeUnavailable: true,
    includeUnpublished: true,
    includeArchived: true,
  });
  const source = all.find((p) => p.id === id);
  if (!source) throw new Error("Product not found.");

  return upsertProductAdmin({
    name: `${source.name} (Copy)`,
    slug: `${source.slug}-copy-${Date.now().toString().slice(-4)}`,
    short_description: source.short_description,
    description: source.description,
    price: source.price,
    pricing_type: source.pricing_type ?? "fixed",
    price_per_kg: source.price_per_kg ?? null,
    variants: source.variants,
    category_id: source.category_id,
    category_ids: source.category_ids ?? [source.category_id],
    tags: source.tags,
    ingredients: source.ingredients,
    allergens: source.allergens,
    shelf_life: source.shelf_life,
    serving_size: source.serving_size,
    how_its_made: source.how_its_made,
    customisation_notes: source.customisation_notes,
    is_featured: false,
    is_available: source.is_available,
    is_published: false,
    is_archived: false,
    sort_order: (source.sort_order ?? 0) + 1,
    seo_title: source.seo_title,
    seo_description: source.seo_description,
    images: source.images.map((im, i) => ({
      url: im.url,
      alt: im.alt,
      sort_order: i,
    })),
  });
}

export async function bulkUpdateProductsAdmin(
  ids: string[],
  action:
    | "publish"
    | "unpublish"
    | "available"
    | "unavailable"
    | "archive"
    | "delete"
    | "assign_category",
  categoryId?: string
): Promise<void> {
  if (ids.length === 0) return;
  if (action === "delete") {
    for (const id of ids) {
      await deleteProductAdmin(id);
    }
    return;
  }

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const idSet = new Set(ids);
    db.products = db.products.map((p) => {
      if (!idSet.has(p.id)) return p;
      if (action === "publish") return { ...p, is_published: true, is_archived: false };
      if (action === "unpublish") return { ...p, is_published: false };
      if (action === "available") return { ...p, is_available: true };
      if (action === "unavailable") return { ...p, is_available: false };
      if (action === "archive") return { ...p, is_archived: true, is_published: false };
      if (action === "assign_category" && categoryId) {
        const nextCats = Array.from(
          new Set([...(p.category_ids ?? [p.category_id]), categoryId])
        ).filter(Boolean);
        return { ...p, category_id: nextCats[0], category_ids: nextCats };
      }
      return p;
    });
    if (action === "assign_category" && categoryId) {
      for (const pid of ids) {
        if (
          !db.product_categories.some(
            (l) => l.product_id === pid && l.category_id === categoryId
          )
        ) {
          db.product_categories.push({
            product_id: pid,
            category_id: categoryId,
            sort_order: 0,
          });
        }
      }
    }
    await writeLocalDb(db);
    return;
  }

  const admin = createSupabaseAdminClient();
  if (action === "publish") {
    await admin
      .from("products")
      .update({ is_published: true, is_archived: false })
      .in("id", ids);
  } else if (action === "unpublish") {
    await admin.from("products").update({ is_published: false }).in("id", ids);
  } else if (action === "available") {
    await admin.from("products").update({ is_available: true }).in("id", ids);
  } else if (action === "unavailable") {
    await admin.from("products").update({ is_available: false }).in("id", ids);
  } else if (action === "archive") {
    await admin
      .from("products")
      .update({ is_archived: true, is_published: false })
      .in("id", ids);
  } else if (action === "assign_category" && categoryId) {
    await admin.from("product_categories").upsert(
      ids.map((pid) => ({
        product_id: pid,
        category_id: categoryId,
        sort_order: 0,
      })),
      { onConflict: "product_id,category_id", ignoreDuplicates: true }
    );
  }
}

export async function reorderProductsAdmin(orderedIds: string[]): Promise<void> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const orderMap = new Map(orderedIds.map((id, i) => [id, i]));
    db.products = db.products.map((p) =>
      orderMap.has(p.id) ? { ...p, sort_order: orderMap.get(p.id)! } : p
    );
    await writeLocalDb(db);
    return;
  }
  const admin = createSupabaseAdminClient();
  await Promise.all(
    orderedIds.map((id, idx) =>
      admin.from("products").update({ sort_order: idx }).eq("id", id)
    )
  );
}

// ---------- Categories & Tags CRUD ----------

export async function upsertCategoryAdmin(input: {
  id?: string;
  name: string;
  slug: string;
  sort_order: number;
  description: string;
  icon: string;
  color: string;
  is_visible: boolean;
}): Promise<Category> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const id = input.id || crypto.randomUUID();
    const idx = db.categories.findIndex((c) => c.id === id);
    const record: Category = {
      id,
      name: input.name,
      slug: slugify(input.slug || input.name),
      sort_order: input.sort_order,
      description: input.description,
      icon: input.icon,
      color: input.color,
      is_visible: input.is_visible,
    };
    if (idx >= 0) db.categories[idx] = record;
    else db.categories.push(record);
    await writeLocalDb(db);
    return record;
  }

  const admin = createSupabaseAdminClient();
  const baseCatPayload = {
    name: input.name,
    slug: slugify(input.slug || input.name),
    sort_order: input.sort_order,
  };
  const payload = {
    ...baseCatPayload,
    description: input.description,
    icon: input.icon,
    color: input.color,
    is_visible: input.is_visible,
  };

  if (input.id) {
    let { data, error } = await admin
      .from("categories")
      .update(payload)
      .eq("id", input.id)
      .select("*")
      .single();
    if (error && /column .* does not exist|schema cache/i.test(error.message)) {
      ({ data, error } = await admin
        .from("categories")
        .update(baseCatPayload)
        .eq("id", input.id)
        .select("*")
        .single());
    }
    if (error || !data) throw new Error(error?.message || "Failed to update category.");
    return data as Category;
  }
  let { data, error } = await admin
    .from("categories")
    .insert(payload)
    .select("*")
    .single();
  if (error && /column .* does not exist|schema cache/i.test(error.message)) {
    ({ data, error } = await admin
      .from("categories")
      .insert(baseCatPayload)
      .select("*")
      .single());
  }
  if (error || !data) throw new Error(error?.message || "Failed to create category.");
  return data as Category;
}

export async function deleteCategoryAdmin(
  id: string,
  reassignCategoryId?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    if (reassignCategoryId && reassignCategoryId !== id) {
      db.products = db.products.map((p) =>
        p.category_id === id ? { ...p, category_id: reassignCategoryId } : p
      );
      db.product_categories = db.product_categories.map((l) =>
        l.category_id === id ? { ...l, category_id: reassignCategoryId } : l
      );
    } else {
      db.product_categories = db.product_categories.filter(
        (l) => l.category_id !== id
      );
      db.products = db.products.map((p) => {
        if (p.category_id !== id) return p;
        const remaining = db.product_categories.find((l) => l.product_id === p.id);
        return { ...p, category_id: remaining?.category_id || "" };
      });
    }
    db.categories = db.categories.filter((c) => c.id !== id);
    await writeLocalDb(db);
    return;
  }

  const admin = createSupabaseAdminClient();
  if (reassignCategoryId && reassignCategoryId !== id) {
    await admin
      .from("products")
      .update({ category_id: reassignCategoryId })
      .eq("category_id", id);
    const { data: affected } = await admin
      .from("product_categories")
      .select("product_id")
      .eq("category_id", id);
    const pids = ((affected as Array<{ product_id: string }>) ?? []).map(
      (r) => r.product_id
    );
    if (pids.length > 0) {
      await admin.from("product_categories").upsert(
        pids.map((pid) => ({
          product_id: pid,
          category_id: reassignCategoryId,
          sort_order: 0,
        })),
        { onConflict: "product_id,category_id", ignoreDuplicates: true }
      );
    }
  } else {
    await admin.from("products").update({ category_id: null }).eq("category_id", id);
  }

  const { error } = await admin.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function reorderCategoriesAdmin(orderedIds: string[]): Promise<void> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const map = new Map(orderedIds.map((id, i) => [id, i + 1]));
    db.categories = db.categories.map((c) =>
      map.has(c.id) ? { ...c, sort_order: map.get(c.id)! } : c
    );
    await writeLocalDb(db);
    return;
  }
  const admin = createSupabaseAdminClient();
  await Promise.all(
    orderedIds.map((id, idx) =>
      admin.from("categories").update({ sort_order: idx + 1 }).eq("id", id)
    )
  );
}

export async function setCategoryProductsAdmin(
  categoryId: string,
  orderedProductIds: string[]
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    db.product_categories = [
      ...db.product_categories.filter((l) => l.category_id !== categoryId),
      ...orderedProductIds.map((pid, idx) => ({
        product_id: pid,
        category_id: categoryId,
        sort_order: idx,
      })),
    ];
    await writeLocalDb(db);
    return;
  }
  const admin = createSupabaseAdminClient();
  await admin
    .from("product_categories")
    .delete()
    .eq("category_id", categoryId);
  if (orderedProductIds.length > 0) {
    await admin.from("product_categories").insert(
      orderedProductIds.map((pid, idx) => ({
        product_id: pid,
        category_id: categoryId,
        sort_order: idx,
      }))
    );
  }
}

export async function upsertTagAdmin(input: {
  id?: string;
  name: string;
  slug: string;
  color: string;
  is_visible: boolean;
  sort_order: number;
}): Promise<TagFilter> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const id = input.id || crypto.randomUUID();
    const idx = db.tags.findIndex((t) => t.id === id);
    const record: TagFilter = {
      id,
      name: input.name,
      slug: slugify(input.slug || input.name),
      color: input.color,
      is_visible: input.is_visible,
      sort_order: input.sort_order,
    };
    if (idx >= 0) db.tags[idx] = record;
    else db.tags.push(record);
    await writeLocalDb(db);
    return record;
  }
  const admin = createSupabaseAdminClient();
  const payload = {
    name: input.name,
    slug: slugify(input.slug || input.name),
    color: input.color,
    is_visible: input.is_visible,
    sort_order: input.sort_order,
  };
  if (input.id) {
    const { data, error } = await admin
      .from("tags")
      .update(payload)
      .eq("id", input.id)
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to update tag.");
    return data as TagFilter;
  }
  const { data, error } = await admin
    .from("tags")
    .insert(payload)
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message || "Failed to create tag.");
  return data as TagFilter;
}

export async function deleteTagAdmin(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    db.tags = db.tags.filter((t) => t.id !== id);
    await writeLocalDb(db);
    return;
  }
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("tags").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ---------- Reviews & Stats ----------

export async function updateReviewStatusAdmin(
  id: string,
  status: ReviewStatus
): Promise<Review> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const idx = db.reviews.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error("Review not found.");
    db.reviews[idx] = { ...db.reviews[idx], status };
    await writeLocalDb(db);
    return db.reviews[idx];
  }
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("reviews")
    .update({ status })
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message || "Review update failed.");
  return data as Review;
}

export async function addAdminReview(input: {
  name: string;
  rating: number;
  comment: string;
  product_id: string | null;
}): Promise<Review> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const prod = input.product_id
      ? db.products.find((p) => p.id === input.product_id)
      : undefined;
    const review: Review = {
      id: crypto.randomUUID(),
      name: input.name,
      rating: input.rating,
      comment: input.comment,
      product_id: input.product_id,
      product_name: prod?.name,
      status: "approved",
      created_at: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    await writeLocalDb(db);
    return review;
  }
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("reviews")
    .insert({
      name: input.name,
      rating: input.rating,
      comment: input.comment,
      product_id: input.product_id || null,
      status: "approved",
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message || "Review insert failed.");
  return data as Review;
}

export async function updateSiteStatsAdmin(stats: SiteStats): Promise<SiteStats> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    db.site_stats = stats;
    await writeLocalDb(db);
    return stats;
  }
  const admin = createSupabaseAdminClient();
  const entries = [
    { key: "happy_customers", value: String(stats.happy_customers) },
    { key: "orders_delivered", value: String(stats.orders_delivered) },
    { key: "flavours_created", value: String(stats.flavours_created) },
    { key: "years_baking", value: String(stats.years_baking) },
    { key: "awards_note", value: stats.awards_note ?? "" },
    { key: "contact_note", value: stats.contact_note ?? "" },
    {
      key: "hide_empty_categories",
      value: stats.hide_empty_categories ? "true" : "false",
    },
  ];
  const { error } = await admin
    .from("site_stats")
    .upsert(entries, { onConflict: "key" });
  if (error) throw new Error(error.message);
  return stats;
}
