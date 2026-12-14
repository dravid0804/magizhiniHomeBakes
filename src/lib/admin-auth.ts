import crypto from "node:crypto";
import { cookies } from "next/headers";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

const DEMO_COOKIE = "mhb_demo_admin";

function getDemoSecret(): string {
  return (
    process.env.DEMO_ADMIN_SECRET ||
    process.env.OWNER_EMAIL ||
    "magizhini-local-dev-secret-key"
  );
}

export function getDemoAdminCredentials() {
  return {
    email: process.env.DEMO_ADMIN_EMAIL || "owner@magizhinibakes.com",
    password: process.env.DEMO_ADMIN_PASSWORD || "magizhini-admin-demo",
  };
}

export function createDemoSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 1000 * 60 * 60 * 24 })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getDemoSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyDemoSessionToken(token: string): string | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getDemoSecret())
    .update(payload)
    .digest("base64url");
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      email: string;
      exp: number;
    };
    if (Date.now() > parsed.exp) return null;
    return parsed.email;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<{
  authenticated: boolean;
  email: string | null;
  mode: "supabase" | "demo";
}> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const token = cookieStore.get(DEMO_COOKIE)?.value;
    if (!token) return { authenticated: false, email: null, mode: "demo" };
    const email = verifyDemoSessionToken(token);
    return {
      authenticated: Boolean(email),
      email,
      mode: "demo",
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return { authenticated: false, email: null, mode: "supabase" };
  }

  const allowedAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (allowedAdmin && user.email.toLowerCase() !== allowedAdmin) {
    return { authenticated: false, email: null, mode: "supabase" };
  }

  return {
    authenticated: true,
    email: user.email,
    mode: "supabase",
  };
}

export const DEMO_ADMIN_COOKIE_NAME = DEMO_COOKIE;
