import { NextResponse } from "next/server";
import {
  createDemoSessionToken,
  DEMO_ADMIN_COOKIE_NAME,
  getDemoAdminCredentials,
} from "@/lib/admin-auth";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { email, password } = (await request.json()) as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const demo = getDemoAdminCredentials();
      if (
        email.trim().toLowerCase() === demo.email.toLowerCase() &&
        password === demo.password
      ) {
        const token = createDemoSessionToken(demo.email);
        const res = NextResponse.json({
          authenticated: true,
          email: demo.email,
          mode: "demo",
        });
        res.cookies.set(DEMO_ADMIN_COOKIE_NAME, token, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24,
        });
        return res;
      }
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Invalid login credentials." },
        { status: 401 }
      );
    }

    const allowedAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (
      allowedAdmin &&
      data.user.email?.toLowerCase() !== allowedAdmin
    ) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "This account is not authorized for the owner admin panel." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      email: data.user.email,
      mode: "supabase",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed." },
      { status: 500 }
    );
  }
}
