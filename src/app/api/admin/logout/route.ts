import { NextResponse } from "next/server";
import { DEMO_ADMIN_COOKIE_NAME } from "@/lib/admin-auth";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function POST() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(DEMO_ADMIN_COOKIE_NAME);
  return res;
}
