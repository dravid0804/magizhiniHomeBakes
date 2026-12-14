import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import {
  deleteCategoryAdmin,
  getCategories,
  getProducts,
  getTags,
  reorderCategoriesAdmin,
  setCategoryProductsAdmin,
  upsertCategoryAdmin,
} from "@/lib/db";
import { categoryUpsertSchema } from "@/lib/validation";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [categories, tags, products] = await Promise.all([
    getCategories({ includeHidden: true }),
    getTags({ includeHidden: true }),
    getProducts({
      includeUnavailable: true,
      includeUnpublished: true,
      includeArchived: false,
    }),
  ]);
  return NextResponse.json({ categories, tags, products });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = categoryUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid category data.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }
    const category = await upsertCategoryAdmin(parsed.data);
    revalidateTag("storefront", "max");
    revalidatePath("/");
    revalidatePath("/products");
    return NextResponse.json({ category });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save category." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      type: "reorder" | "assign_products";
      orderedIds?: string[];
      categoryId?: string;
      productIds?: string[];
    };

    if (body.type === "reorder" && Array.isArray(body.orderedIds)) {
      await reorderCategoriesAdmin(body.orderedIds);
      revalidateTag("storefront", "max");
      revalidatePath("/");
      revalidatePath("/products");
      return NextResponse.json({ reordered: true });
    }

    if (
      body.type === "assign_products" &&
      body.categoryId &&
      Array.isArray(body.productIds)
    ) {
      await setCategoryProductsAdmin(body.categoryId, body.productIds);
      revalidateTag("storefront", "max");
      revalidatePath("/");
      revalidatePath("/products");
      return NextResponse.json({ updated: true });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const reassignTo = searchParams.get("reassignTo") || undefined;
  if (!id) {
    return NextResponse.json({ error: "Category id is required." }, { status: 400 });
  }
  try {
    await deleteCategoryAdmin(id, reassignTo);
    revalidateTag("storefront", "max");
    revalidatePath("/");
    revalidatePath("/products");
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete category." },
      { status: 500 }
    );
  }
}
