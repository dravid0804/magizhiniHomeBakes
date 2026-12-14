export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const PER_KG_VARIANT_MARKER = "__per_kg__";

export function isPerKgProduct(product: {
  pricing_type?: "fixed" | "per_kg";
  price_per_kg?: number | null;
  variants?: Array<{ weight?: string; price: number }>;
}): boolean {
  if (product.pricing_type === "per_kg" && Number(product.price_per_kg) > 0) {
    return true;
  }
  return Boolean(
    Array.isArray(product.variants) &&
      product.variants.some((v) => v.weight === PER_KG_VARIANT_MARKER && Number(v.price) > 0)
  );
}

export function getPricePerKg(product: {
  pricing_type?: "fixed" | "per_kg";
  price_per_kg?: number | null;
  price: number;
  variants?: Array<{ weight?: string; price: number }>;
}): number {
  if (product.pricing_type === "per_kg" && Number(product.price_per_kg) > 0) {
    return Number(product.price_per_kg);
  }
  const marked = Array.isArray(product.variants)
    ? product.variants.find((v) => v.weight === PER_KG_VARIANT_MARKER && Number(v.price) > 0)
    : undefined;
  return marked ? Number(marked.price) : Number(product.price);
}

export function roundWeightKg(weight: number): number {
  if (!Number.isFinite(weight)) return 0.5;
  const clamped = Math.min(50, Math.max(0.1, weight));
  return Math.round(clamped * 100) / 100;
}

export function calculateKgCost(pricePerKg: number, weightKg: number): number {
  return Math.max(1, Math.round(Number(pricePerKg) * roundWeightKg(weightKg)));
}

export function formatWeightKg(weightKg: number): string {
  const rounded = roundWeightKg(weightKg);
  return `${Number(rounded.toFixed(2))} kg`;
}

export function formatKgVariantLabel(weightKg: number, pricePerKg: number): string {
  return `${formatWeightKg(weightKg)} (${formatINR(pricePerKg)}/kg)`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function generateOrderCode(sequenceNum?: number): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const suffix =
    typeof sequenceNum === "number"
      ? String(sequenceNum).padStart(4, "0")
      : String(Math.floor(1000 + Math.random() * 9000));
  return `MHB-${yyyy}${mm}${dd}-${suffix}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MH";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Warm chocolate-and-cream SVG blur placeholder for next/image
const shimmerSvg = `
<svg width="800" height="800" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop stop-color="#4E2F1A" offset="0%" />
      <stop stop-color="#6B4226" offset="50%" />
      <stop stop-color="#4E2F1A" offset="100%" />
    </linearGradient>
  </defs>
  <rect width="800" height="800" fill="url(#g)" />
</svg>`;

export const BLUR_DATA_URL = `data:image/svg+xml;base64,${
  typeof Buffer !== "undefined"
    ? Buffer.from(shimmerSvg).toString("base64")
    : ""
}`;
