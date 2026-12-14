import crypto from "node:crypto";
import { cookies } from "next/headers";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const DEMO_ADMIN_COOKIE_NAME = "mhb_demo_admin";
export const ADMIN_SESSION_META_COOKIE = "mhb_admin_meta";

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.DEMO_ADMIN_SECRET ||
    "magizhini-local-dev-secret-key"
  );
}

export function getDemoAdminCredentials() {
  return {
    email: process.env.DEMO_ADMIN_EMAIL || "owner@magizhinibakes.com",
    password: process.env.DEMO_ADMIN_PASSWORD || "magizhini-admin-demo",
  };
}

export function getOwnerEmailAllowlist(): string[] {
  const candidates = [process.env.ADMIN_EMAIL, process.env.OWNER_EMAIL]
    .filter((v): v is string => Boolean(v && v.trim() && v !== "owner@example.com"))
    .map((v) => v.trim().toLowerCase());
  return Array.from(new Set(candidates));
}

export function createDemoSessionToken(email: string, rememberMe = false): string {
  const ttlMs = rememberMe ? 1000 * 60 * 60 * 24 * 30 : 1000 * 60 * 60 * 8;
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + ttlMs })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyDemoSessionToken(token: string): string | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  if (sig.length !== expected.length) return null;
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

export function createSessionMetaToken(rememberMe: boolean): string {
  const ttlMs = rememberMe ? 1000 * 60 * 60 * 24 * 30 : 1000 * 60 * 60 * 8;
  const payload = Buffer.from(
    JSON.stringify({ rememberMe, exp: Date.now() + ttlMs })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionMetaToken(token: string | undefined): boolean {
  if (!token) return true; // Backwards-compatible if Supabase token refreshed
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      exp: number;
    };
    return Date.now() <= parsed.exp;
  } catch {
    return false;
  }
}

export async function isAuthorizedOwnerEmail(
  userId: string,
  email: string
): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const allowlist = getOwnerEmailAllowlist();
  if (allowlist.includes(normalized)) {
    return true;
  }

  // Also check public.admin_users via service role (authoritative DB allowlist)
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("admin_users")
      .select("id")
      .or(`user_id.eq.${userId},email.ilike.${normalized}`)
      .limit(1)
      .maybeSingle();
    return Boolean(data);
  } catch {
    return false;
  }
}

export async function getAdminSession(): Promise<{
  authenticated: boolean;
  email: string | null;
  mode: "supabase" | "demo";
}> {
  const cookieStore = await cookies();
  const metaValid = verifySessionMetaToken(
    cookieStore.get(ADMIN_SESSION_META_COOKIE)?.value
  );

  if (!isSupabaseConfigured()) {
    const token = cookieStore.get(DEMO_ADMIN_COOKIE_NAME)?.value;
    if (!token || !metaValid) {
      return { authenticated: false, email: null, mode: "demo" };
    }
    const email = verifyDemoSessionToken(token);
    return {
      authenticated: Boolean(email),
      email,
      mode: "demo",
    };
  }

  if (!metaValid) {
    return { authenticated: false, email: null, mode: "supabase" };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return { authenticated: false, email: null, mode: "supabase" };
  }

  const authorized = await isAuthorizedOwnerEmail(user.id, user.email);
  if (!authorized) {
    return { authenticated: false, email: null, mode: "supabase" };
  }

  return {
    authenticated: true,
    email: user.email,
    mode: "supabase",
  };
}
