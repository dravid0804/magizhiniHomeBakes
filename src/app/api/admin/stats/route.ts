import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { getSiteStats, updateSiteStatsAdmin } from "@/lib/db";
import type { SiteStats } from "@/types";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const stats = await getSiteStats();
  return NextResponse.json({ stats });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as SiteStats;
    const updated = await updateSiteStatsAdmin({
      happy_customers: Number(body.happy_customers) || 0,
      orders_delivered: Number(body.orders_delivered) || 0,
      flavours_created: Number(body.flavours_created) || 0,
      years_baking: Number(body.years_baking) || 0,
      awards_note: body.awards_note || "",
      contact_note: body.contact_note || "",
      hide_empty_categories: Boolean(body.hide_empty_categories),
    });
    revalidateTag("storefront", "max");
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/products");
    revalidatePath("/contact");
    return NextResponse.json({ stats: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update stats." },
      { status: 500 }
    );
  }
}
