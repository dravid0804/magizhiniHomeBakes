export interface Category {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  description?: string;
  icon?: string;
  color?: string;
  is_visible?: boolean;
}

export interface TagFilter {
  id: string;
  name: string;
  slug: string;
  color?: string;
  is_visible: boolean;
  sort_order: number;
}

export interface ProductVariant {
  label: string;
  price: number;
  weight?: string;
}

export type PricingType = "fixed" | "per_kg";

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt: string;
  sort_order: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  description: string;
  price: number;
  pricing_type?: PricingType;
  price_per_kg?: number | null;
  variants: ProductVariant[];
  category_id: string;
  category?: Category;
  category_ids?: string[];
  categories?: Category[];
  tags: string[];
  ingredients: string;
  allergens: string;
  shelf_life: string;
  serving_size: string;
  how_its_made?: string;
  customisation_notes?: string;
  rating_avg: number;
  review_count?: number;
  is_featured: boolean;
  is_available: boolean;
  is_published?: boolean;
  is_archived?: boolean;
  sort_order?: number;
  seo_title?: string;
  seo_description?: string;
  is_placeholder_image?: boolean;
  created_at: string;
  images: ProductImage[];
}

export interface CartItem {
  key: string; // productId + variantLabel or productId + per_kg
  productId: string;
  slug: string;
  name: string;
  image: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  pricingType?: PricingType;
  weightKg?: number;
  pricePerKg?: number;
  notes?: string;
}

export interface OrderAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface OrderItemPayload {
  productId: string;
  slug: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  pricingType?: PricingType;
  weightKg?: number;
  pricePerKg?: number;
  notes?: string;
  image?: string;
}

export type OrderStatus = "new" | "contacted" | "confirmed" | "delivered" | "cancelled";

export interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  email: string;
  address: OrderAddress;
  delivery_type: "delivery" | "pickup";
  preferred_date: string;
  preferred_slot: string;
  notes?: string;
  admin_notes?: string;
  items: OrderItemPayload[];
  total: number;
  status: OrderStatus;
  created_at: string;
}

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface Review {
  id: string;
  name: string;
  rating: number;
  comment: string;
  product_id: string | null;
  product_name?: string;
  status: ReviewStatus;
  created_at: string;
}

export interface SiteStats {
  happy_customers: number;
  orders_delivered: number;
  flavours_created: number;
  years_baking: number;
  awards_note?: string;
  contact_note?: string;
  hide_empty_categories?: boolean;
}
