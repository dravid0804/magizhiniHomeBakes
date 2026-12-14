import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_META_COOKIE,
  createDemoSessionToken,
  createSessionMetaToken,
  DEMO_ADMIN_COOKIE_NAME,
  getDemoAdminCredentials,
  isAuthorizedOwnerEmail,
} from "@/lib/admin-auth";
import {
  getClientIp,
  peekRateLimit,
  recordRateFailure,
  resetRateLimit,
} from "@/lib/rate-limit";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    const { email, password, rememberMe } = (await request.json()) as {
      email?: string;
      password?: string;
      rememberMe?: boolean;
    };

    const normalizedEmail = (email || "").trim().toLowerCase();
    const rateKey = `admin-login:${ip}:${normalizedEmail}`;
    const peek = peekRateLimit(rateKey, 5, 15 * 60_000);
    if (peek.blocked) {
      return NextResponse.json(
        {
          error: `Too many failed attempts. Please wait ${peek.retryAfterSec} seconds before trying again.`,
        },
        { status: 429 }
      );
    }

    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 400 }
      );
    }

    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      new URL(request.url).protocol === "https:";
    const remember = Boolean(rememberMe);
    const metaMaxAge = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 8;
    const metaToken = createSessionMetaToken(remember);

    if (!isSupabaseConfigured()) {
      const demo = getDemoAdminCredentials();
      if (
        normalizedEmail === demo.email.toLowerCase() &&
        password === demo.password
      ) {
        resetRateLimit(rateKey);
        const token = createDemoSessionToken(demo.email, remember);
        const res = NextResponse.json({
          authenticated: true,
          email: demo.email,
          mode: "demo",
        });
        res.cookies.set(DEMO_ADMIN_COOKIE_NAME, token, {
          httpOnly: true,
          sameSite: "lax",
          secure: isHttps,
          path: "/",
          maxAge: metaMaxAge,
        });
        res.cookies.set(ADMIN_SESSION_META_COOKIE, metaToken, {
          httpOnly: true,
          sameSite: "lax",
          secure: isHttps,
          path: "/",
          maxAge: metaMaxAge,
        });
        return res;
      }

      const fails = recordRateFailure(rateKey);
      await new Promise((r) => setTimeout(r, Math.min(1500, fails * 250)));
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user || !data.user.email) {
      const fails = recordRateFailure(rateKey);
      await new Promise((r) => setTimeout(r, Math.min(1500, fails * 250)));
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    const isOwner = await isAuthorizedOwnerEmail(data.user.id, data.user.email);
    if (!isOwner) {
      await supabase.auth.signOut();
      recordRateFailure(rateKey);
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 403 }
      );
    }

    resetRateLimit(rateKey);
    const res = NextResponse.json({
      authenticated: true,
      email: data.user.email,
      mode: "supabase",
    });
    res.cookies.set(ADMIN_SESSION_META_COOKIE, metaToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: metaMaxAge,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Invalid credentials" },
      { status: 500 }
    );
  }
}
