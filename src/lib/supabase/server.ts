import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export function createSupabasePublicClient() {
  const url = getNormalizedSupabaseUrl()!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function getNormalizedSupabaseUrl(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw || !raw.startsWith("https://")) return undefined;
  try {
    return new URL(raw).origin;
  } catch {
    return undefined;
  }
}

export function isSupabaseConfigured(): boolean {
  if (
    process.env.VERCEL !== "1" &&
    process.env["LOCAL_PREVIEW_MODE"] === "1"
  ) {
    return false;
  }
  const url = getNormalizedSupabaseUrl();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      key &&
      !url.includes("your-project-ref") &&
      !key.includes("your-supabase")
  );
}

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const url = getNormalizedSupabaseUrl()!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component context cannot set cookies directly; handled by route handlers
        }
      },
    },
  });
}
