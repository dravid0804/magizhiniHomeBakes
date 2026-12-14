/**
 * Create or promote the single owner account in Supabase Auth + public.admin_users.
 * Usage:
 *   npx tsx scripts/create-owner.ts owner@example.com "StrongOneTimePass123!"
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local (or environment).
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();
  const [, , emailArg, passwordArg] = process.argv;
  const email = (emailArg || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = passwordArg || "";

  if (!email || !password || password.length < 8) {
    console.error(
      "Usage: npx tsx scripts/create-owner.ts <owner-email> <password-min-8-chars>"
    );
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || url.includes("your-project-ref")) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listErr } = await admin.auth.admin.listUsers();
  if (listErr) throw listErr;

  let userId = listData.users.find(
    (u) => u.email?.toLowerCase() === email
  )?.id;

  if (!userId) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (createErr || !created.user) {
      throw createErr || new Error("Failed to create owner user.");
    }
    userId = created.user.id;
    console.log(`Created Supabase Auth owner user: ${email} (${userId})`);
  } else {
    const { error: updErr } = await admin.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
    });
    if (updErr) throw updErr;
    console.log(`Updated password for existing owner user: ${email} (${userId})`);
  }

  const { error: upsertErr } = await admin
    .from("admin_users")
    .upsert({ user_id: userId, email, role: "owner" }, { onConflict: "email" });

  if (upsertErr) throw upsertErr;

  console.log("Owner added to public.admin_users. You can now sign in at /admin/login.");
  console.log("Remember to set ADMIN_EMAIL=" + email + " in .env.local and Vercel.");
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
