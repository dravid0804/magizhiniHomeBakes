import { NextResponse } from "next/server";
import { getAdminSession, getDemoAdminCredentials } from "@/lib/admin-auth";

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({
    authenticated: session.authenticated,
    email: session.email,
    mode: session.mode,
    demoHint:
      session.mode === "demo"
        ? { email: getDemoAdminCredentials().email }
        : undefined,
  });
}
