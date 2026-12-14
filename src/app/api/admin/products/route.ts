import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import {
  bulkUpdateProductsAdmin,
  deleteProductAdmin,
  duplicateProductAdmin,
  getCategories,
  getProducts,
  getTags,
  reorderProductsAdmin,
  upsertProductAdmin,
} from "@/lib/db";
import { productUpsertSchema } from "@/lib/validation";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [products, categories, tags] = await Promise.all([
    getProducts({
      includeUnavailable: true,
      includeUnpublished: true,
      includeArchived: true,
    }),
    getCategories({ includeHidden: true }),
    getTags({ includeHidden: true }),
  ]);
  return NextResponse.json({ products, categories, tags });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = productUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid product data.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }
    const saved = await upsertProductAdmin(parsed.data);
    revalidateTag("storefront", "max");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${saved.slug}`);
    return NextResponse.json({ product: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save product." },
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
      type: "bulk" | "duplicate" | "reorder";
      ids?: string[];
      id?: string;
      action?:
        | "publish"
        | "unpublish"
        | "available"
        | "unavailable"
        | "archive"
        | "delete"
        | "assign_category";
      categoryId?: string;
      orderedIds?: string[];
    };

    if (body.type === "duplicate" && body.id) {
      const duplicated = await duplicateProductAdmin(body.id);
      revalidateTag("storefront", "max");
      revalidatePath("/");
      revalidatePath("/products");
      return NextResponse.json({ product: duplicated });
    }

    if (body.type === "reorder" && Array.isArray(body.orderedIds)) {
      await reorderProductsAdmin(body.orderedIds);
      revalidateTag("storefront", "max");
      revalidatePath("/");
      revalidatePath("/products");
      return NextResponse.json({ reordered: true });
    }

    if (body.type === "bulk" && Array.isArray(body.ids) && body.action) {
      await bulkUpdateProductsAdmin(body.ids, body.action, body.categoryId);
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
  if (!id) {
    return NextResponse.json({ error: "Product id is required." }, { status: 400 });
  }
  try {
    await deleteProductAdmin(id);
    revalidateTag("storefront", "max");
    revalidatePath("/");
    revalidatePath("/products");
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete product." },
      { status: 500 }
    );
  }
}
