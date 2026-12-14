import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import {
  addAdminReview,
  getAllReviews,
  updateReviewStatusAdmin,
} from "@/lib/db";
import type { ReviewStatus } from "@/types";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const reviews = await getAllReviews();
    return NextResponse.json({ reviews });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load reviews." },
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
    const { id, status } = (await request.json()) as {
      id?: string;
      status?: ReviewStatus;
    };
    if (!id || !status) {
      return NextResponse.json(
        { error: "Review id and status are required." },
        { status: 400 }
      );
    }
    const review = await updateReviewStatusAdmin(id, status);
    revalidateTag("storefront", "max");
    revalidatePath("/");
    revalidatePath("/reviews");
    return NextResponse.json({ review });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update review." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { name, rating, comment, product_id } = (await request.json()) as {
      name: string;
      rating: number;
      comment: string;
      product_id?: string | null;
    };
    const review = await addAdminReview({
      name,
      rating: Number(rating) || 5,
      comment,
      product_id: product_id || null,
    });
    revalidateTag("storefront", "max");
    revalidatePath("/");
    revalidatePath("/reviews");
    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to add review." },
      { status: 500 }
    );
  }
}
