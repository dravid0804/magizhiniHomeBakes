import { NextResponse } from "next/server";
import { createOrder, getProducts } from "@/lib/db";
import { sendOrderEmails } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  calculateKgCost,
  formatKgVariantLabel,
  getPricePerKg,
  isPerKgProduct,
  roundWeightKg,
} from "@/lib/utils";
import { orderCheckoutSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    const rl = checkRateLimit(`order:${ip}`, 6, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Too many order attempts. Please wait ${rl.retryAfterSec} seconds and try again.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = orderCheckoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check the highlighted fields.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.website && data.website.length > 0) {
      return NextResponse.json({ error: "Spam detected." }, { status: 400 });
    }

    // Reconcile line prices against server catalog where available
    const catalog = await getProducts({ includeUnavailable: false });
    const catalogMap = new Map(catalog.map((p) => [p.id, p]));

    const verifiedItems = data.items.map((item) => {
      const product = catalogMap.get(item.productId);
      if (product && isPerKgProduct(product)) {
        const rate = getPricePerKg(product);
        const weightKg = roundWeightKg(
          typeof item.weightKg === "number" ? item.weightKg : 0.5
        );
        const verifiedUnitPrice = calculateKgCost(rate, weightKg);
        return {
          ...item,
          pricingType: "per_kg" as const,
          weightKg,
          pricePerKg: rate,
          variantLabel: formatKgVariantLabel(weightKg, rate),
          unitPrice: verifiedUnitPrice,
          lineTotal: verifiedUnitPrice * item.quantity,
        };
      }

      let verifiedUnitPrice = item.unitPrice;
      if (product) {
        const matchedVariant = product.variants?.find(
          (v) => v.label === item.variantLabel
        );
        verifiedUnitPrice = matchedVariant ? matchedVariant.price : product.price;
      }
      const lineTotal = verifiedUnitPrice * item.quantity;
      return {
        ...item,
        unitPrice: verifiedUnitPrice,
        lineTotal,
      };
    });

    const total = verifiedItems.reduce((sum, item) => sum + item.lineTotal, 0);

    const order = await createOrder({
      customer_name: data.customer_name,
      phone: data.phone,
      email: data.email,
      address: data.address,
      delivery_type: data.delivery_type,
      preferred_date: data.preferred_date,
      preferred_slot: data.preferred_slot,
      notes: data.notes ?? "",
      items: verifiedItems,
      total,
    });

    let emailMode: "resend" | "preview" | "failed" = "preview";
    try {
      const emailRes = await sendOrderEmails(order);
      emailMode = emailRes.mode;
    } catch (emailErr) {
      console.error("Order saved, but email notification failed:", emailErr);
      emailMode = "failed";
    }

    return NextResponse.json(
      {
        order,
        emailMode,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Order submission error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "We could not submit your order request. Please try again or reach us on WhatsApp.",
      },
      { status: 500 }
    );
  }
}
