import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  ADMIN_SESSION_META_COOKIE,
  DEMO_ADMIN_COOKIE_NAME,
  getOwnerEmailAllowlist,
  verifyDemoSessionToken,
  verifySessionMetaToken,
} from "@/lib/admin-auth";

const PUBLIC_ADMIN_PATHS = new Set([
  "/admin/login",
  "/api/admin/login",
  "/api/admin/logout",
  "/api/admin/session",
]);

function getNormalizedSupabaseUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!url || !url.startsWith("https://")) return undefined;
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
}

function isSupabaseConfiguredInEdge(): boolean {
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

function applyAdminHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/admin") && !pathname.startsWith("/api/admin")) {
    return NextResponse.next();
  }

  // Allow login/session/logout routes without existing auth, still enforce noindex
  if (PUBLIC_ADMIN_PATHS.has(pathname)) {
    return applyAdminHeaders(NextResponse.next());
  }

  const isApi = pathname.startsWith("/api/admin");
  const metaCookie = request.cookies.get(ADMIN_SESSION_META_COOKIE)?.value;
  const metaValid = verifySessionMetaToken(metaCookie);

  const reject = (status: 401 | 403 = 401) => {
    if (isApi) {
      return applyAdminHeaders(
        NextResponse.json(
          { error: status === 403 ? "Forbidden" : "Unauthorized" },
          { status }
        )
      );
    }
    const loginUrl = new URL("/admin/login", request.url);
    return applyAdminHeaders(NextResponse.redirect(loginUrl));
  };

  if (!metaValid) {
    return reject(401);
  }

  if (!isSupabaseConfiguredInEdge()) {
    const demoToken = request.cookies.get(DEMO_ADMIN_COOKIE_NAME)?.value;
    if (!demoToken) return reject(401);
    const email = verifyDemoSessionToken(demoToken);
    if (!email) return reject(401);
    return applyAdminHeaders(NextResponse.next());
  }

  const response = NextResponse.next({ request });
  const supabase = createServerClient(
    getNormalizedSupabaseUrl()!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return reject(401);
  }

  const allowlist = getOwnerEmailAllowlist();
  const normalized = user.email.trim().toLowerCase();
  let authorized = allowlist.includes(normalized);

  if (!authorized && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const checkRes = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/admin_users?select=id&or=(user_id.eq.${encodeURIComponent(
          user.id
        )},email.ilike.${encodeURIComponent(normalized)})&limit=1`,
        {
          headers: {
            apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          },
        }
      );
      if (checkRes.ok) {
        const rows = (await checkRes.json()) as unknown[];
        authorized = rows.length > 0;
      }
    } catch {
      authorized = false;
    }
  }

  if (!authorized) {
    return reject(403);
  }

  return applyAdminHeaders(response);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
