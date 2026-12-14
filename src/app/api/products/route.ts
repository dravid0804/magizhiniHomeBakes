import { NextResponse } from "next/server";
import { getCategories, getProducts, getSiteStats, getTags } from "@/lib/db";

export async function GET() {
  try {
    const [products, categories, tags, stats] = await Promise.all([
      getProducts(),
      getCategories(),
      getTags(),
      getSiteStats(),
    ]);
    return NextResponse.json({ products, categories, tags, stats });
  } catch {
    return NextResponse.json({ error: "Failed to fetch catalog." }, { status: 500 });
  }
}
