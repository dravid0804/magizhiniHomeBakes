import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type {
  Category,
  Order,
  OrderStatus,
  Product,
  ProductImage,
  Review,
  ReviewStatus,
  SiteStats,
} from "@/types";
import {
  SEED_CATEGORIES,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_STATS,
} from "@/lib/seed-defaults";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { generateOrderCode } from "@/lib/utils";

interface LocalDatabase {
  categories: Category[];
  products: Product[];
  reviews: Review[];
  orders: Order[];
  site_stats: SiteStats;
}

const LOCAL_DB_PATH = path.join(process.cwd(), "data", "local-db.json");

async function readLocalDb(): Promise<LocalDatabase> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf-8");
    return JSON.parse(raw) as LocalDatabase;
  } catch {
    const initial: LocalDatabase = {
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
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
  images: ProductImage[]
): Product[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const imgMap = new Map<string, ProductImage[]>();
  for (const img of images) {
    const arr = imgMap.get(img.product_id) ?? [];
    arr.push(img);
    imgMap.set(img.product_id, arr);
  }
  return products.map((p) => ({
    ...p,
    price: Number(p.price),
    rating_avg: Number(p.rating_avg || 5),
    variants: Array.isArray(p.variants) ? p.variants : [],
    tags: Array.isArray(p.tags) ? p.tags : [],
    category: catMap.get(p.category_id),
    images: (imgMap.get(p.id) ?? p.images ?? []).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  }));
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    return [...db.categories].sort((a, b) => a.sort_order - b.sort_order);
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error || !data) return SEED_CATEGORIES;
  return data as Category[];
}

export async function getProducts(options?: {
  includeUnavailable?: boolean;
  featuredOnly?: boolean;
}): Promise<Product[]> {
  const includeUnavailable = options?.includeUnavailable ?? false;
  const featuredOnly = options?.featuredOnly ?? false;

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const catMap = new Map(db.categories.map((c) => [c.id, c]));
    return db.products
      .filter((p) => (includeUnavailable ? true : p.is_available))
      .filter((p) => (featuredOnly ? p.is_featured : true))
      .map((p) => ({
        ...p,
        category: catMap.get(p.category_id),
        images: [...(p.images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
      }));
  }

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (!includeUnavailable) query = query.eq("is_available", true);
  if (featuredOnly) query = query.eq("is_featured", true);

  const [{ data: products }, { data: categories }, { data: images }] =
    await Promise.all([
      query,
      supabase.from("categories").select("*").order("sort_order"),
      supabase.from("product_images").select("*").order("sort_order"),
    ]);

  if (!products) return [];
  return hydrateProducts(
    products as Product[],
    (categories as Category[]) ?? [],
    (images as ProductImage[]) ?? []
  );
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) {
    const all = await getProducts({ includeUnavailable: false });
    return all.find((p) => p.slug === slug) ?? null;
  }
  const supabase = await createSupabaseServerClient();
  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("is_available", true)
    .maybeSingle();

  if (!product) return null;

  const [{ data: categories }, { data: images }] = await Promise.all([
    supabase.from("categories").select("*"),
    supabase
      .from("product_images")
      .select("*")
      .eq("product_id", product.id)
      .order("sort_order"),
  ]);

  return hydrateProducts(
    [product as Product],
    (categories as Category[]) ?? [],
    (images as ProductImage[]) ?? []
  )[0];
}

export async function getRelatedProducts(
  product: Product,
  limit = 4
): Promise<Product[]> {
  const all = await getProducts();
  const sameCategory = all.filter(
    (p) => p.id !== product.id && p.category_id === product.category_id
  );
  const others = all.filter(
    (p) => p.id !== product.id && p.category_id !== product.category_id
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export async function getApprovedReviews(): Promise<Review[]> {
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
  const supabase = await createSupabaseServerClient();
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
}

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

export async function getSiteStats(): Promise<SiteStats> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    return db.site_stats;
  }
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("site_stats").select("key, value");
  if (!data || data.length === 0) return SEED_STATS;
  const map = new Map(
    (data as Array<{ key: string; value: string }>).map((row) => [
      row.key,
      row.value,
    ])
  );
  return {
    happy_customers: Number(map.get("happy_customers") ?? SEED_STATS.happy_customers),
    orders_delivered: Number(map.get("orders_delivered") ?? SEED_STATS.orders_delivered),
    flavours_created: Number(map.get("flavours_created") ?? SEED_STATS.flavours_created),
    years_baking: Number(map.get("years_baking") ?? SEED_STATS.years_baking),
    awards_note: map.get("awards_note") ?? SEED_STATS.awards_note,
    contact_note: map.get("contact_note") ?? SEED_STATS.contact_note,
  };
}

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

// ---------- Admin Mutations ----------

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
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const productId = input.id || crypto.randomUUID();
    const existingIdx = db.products.findIndex((p) => p.id === productId);
    const images: ProductImage[] = input.images.map((img, i) => ({
      id: img.id || crypto.randomUUID(),
      product_id: productId,
      url: img.url,
      alt: img.alt || input.name,
      sort_order: i,
    }));

    const record: Product = {
      id: productId,
      slug: input.slug,
      name: input.name,
      short_description: input.short_description,
      description: input.description,
      price: input.price,
      variants: input.variants,
      category_id: input.category_id,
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
    await writeLocalDb(db);
    return record;
  }

  const admin = createSupabaseAdminClient();
  const payload = {
    slug: input.slug,
    name: input.name,
    short_description: input.short_description,
    description: input.description,
    price: input.price,
    variants: input.variants,
    category_id: input.category_id,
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

  let productId = input.id;
  if (productId) {
    const { error } = await admin
      .from("products")
      .update(payload)
      .eq("id", productId);
    if (error) throw new Error(error.message);
    await admin.from("product_images").delete().eq("product_id", productId);
  } else {
    const { data, error } = await admin
      .from("products")
      .insert(payload)
      .select("id")
      .single();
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

  const all = await getProducts({ includeUnavailable: true });
  const saved = all.find((p) => p.id === productId);
  if (!saved) throw new Error("Saved product could not be reloaded.");
  return saved;
}

export async function deleteProductAdmin(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    db.products = db.products.filter((p) => p.id !== id);
    await writeLocalDb(db);
    return;
  }
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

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
  ];
  const { error } = await admin
    .from("site_stats")
    .upsert(entries, { onConflict: "key" });
  if (error) throw new Error(error.message);
  return stats;
}
