import { NextResponse } from "next/server";
import { getCategories, getProducts, getSiteStats } from "@/lib/db";

export async function GET() {
  try {
    const [products, categories, stats] = await Promise.all([
      getProducts(),
      getCategories(),
      getSiteStats(),
    ]);
    return NextResponse.json({ products, categories, stats });
  } catch {
    return NextResponse.json({ error: "Failed to fetch catalog." }, { status: 500 });
  }
}
