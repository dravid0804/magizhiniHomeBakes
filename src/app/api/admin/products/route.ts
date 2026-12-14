import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import {
  deleteProductAdmin,
  getCategories,
  getProducts,
  upsertProductAdmin,
} from "@/lib/db";
import { productUpsertSchema } from "@/lib/validation";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [products, categories] = await Promise.all([
    getProducts({ includeUnavailable: true }),
    getCategories(),
  ]);
  return NextResponse.json({ products, categories });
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
        { error: "Invalid product data.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    const saved = await upsertProductAdmin(parsed.data);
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
