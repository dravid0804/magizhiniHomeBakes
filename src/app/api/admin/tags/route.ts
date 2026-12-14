import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { deleteTagAdmin, getTags, upsertTagAdmin } from "@/lib/db";
import { tagUpsertSchema } from "@/lib/validation";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const tags = await getTags({ includeHidden: true });
  return NextResponse.json({ tags });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = tagUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid tag data.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    const tag = await upsertTagAdmin(parsed.data);
    revalidateTag("storefront", "max");
    revalidatePath("/products");
    return NextResponse.json({ tag });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save tag." },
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
    return NextResponse.json({ error: "Tag id is required." }, { status: 400 });
  }
  try {
    await deleteTagAdmin(id);
    revalidateTag("storefront", "max");
    revalidatePath("/products");
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete tag." },
      { status: 500 }
    );
  }
}
