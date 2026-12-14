import { createClient } from "@supabase/supabase-js";

export function createSupabaseAdminClient() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let url = rawUrl;
  try {
    if (rawUrl) url = new URL(rawUrl).origin;
  } catch {
    url = rawUrl;
  }

  if (!url || !serviceRoleKey || serviceRoleKey.includes("your-supabase")) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing or unconfigured.");
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
