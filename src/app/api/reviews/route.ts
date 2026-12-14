import { NextResponse } from "next/server";
import { createPendingReview, getApprovedReviews } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { reviewSubmitSchema } from "@/lib/validation";

export async function GET() {
  try {
    const reviews = await getApprovedReviews();
    return NextResponse.json({ reviews });
  } catch {
    return NextResponse.json({ error: "Failed to load reviews." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    const rl = checkRateLimit(`review:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Please wait ${rl.retryAfterSec}s before submitting another review.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = reviewSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fill out all required review fields.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (parsed.data.website && parsed.data.website.length > 0) {
      return NextResponse.json({ error: "Spam detected." }, { status: 400 });
    }

    const review = await createPendingReview({
      name: parsed.data.name,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      product_id: parsed.data.product_id || null,
    });

    return NextResponse.json(
      {
        review,
        message: "Thank you! Your review has been submitted and will appear once approved.",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to submit review." },
      { status: 500 }
    );
  }
}
