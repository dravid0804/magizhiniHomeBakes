import { NextResponse } from "next/server";
import { sendContactEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { contactSubmitSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    const rl = checkRateLimit(`contact:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Please wait ${rl.retryAfterSec}s before sending another message.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = contactSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your contact form inputs.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (parsed.data.website && parsed.data.website.length > 0) {
      return NextResponse.json({ error: "Spam detected." }, { status: 400 });
    }

    const res = await sendContactEmail(parsed.data);
    return NextResponse.json({
      success: true,
      mode: res.mode,
      message: "Message sent! We will get back to you shortly.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send message." },
      { status: 500 }
    );
  }
}
