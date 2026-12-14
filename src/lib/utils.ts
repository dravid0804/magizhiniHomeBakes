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
