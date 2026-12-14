"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useToast } from "@/components/ui/Toast";

export default function AdminLoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<"supabase" | "demo">("supabase");

  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then((d: { authenticated?: boolean; mode?: "supabase" | "demo" }) => {
        if (d.mode) setMode(d.mode);
        if (d.authenticated) {
          router.replace("/admin");
        }
      })
      .catch(() => {});
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !json.authenticated) {
        setError(json.error || "Invalid credentials");
        return;
      }
      showToast("Signed in to Magizhini Owner CMS");
      window.location.assign("/admin");
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 pt-12 sm:pt-16 pb-20">
      <div className="stitched-panel p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          <div className="mx-auto relative h-16 w-16 overflow-hidden rounded-full border-2 border-gold-bright bg-cream shadow-lg">
            <Image
              src={BRAND.logoPath}
              alt={BRAND.name}
              fill
              sizes="64px"
              className="object-cover"
            />
          </div>
          <p className="font-script text-2xl text-gold-bright">Owner Portal</p>
          <h1 className="font-serif text-3xl font-bold text-cream">
            Kitchen Admin Sign In
          </h1>
          <p className="text-xs text-oat">
            Authorized owner access only.
          </p>
        </div>

        {mode === "demo" && (
          <div className="rounded-2xl border border-gold/40 bg-darker/80 p-3.5 text-xs text-oat space-y-1">
            <p className="font-semibold text-gold-bright">
              Local Preview Auth Active
            </p>
            <p>
              Demo owner email: <code className="text-cream">owner@magizhinibakes.com</code>
              <br />
              Demo password: <code className="text-cream">magizhini-admin-demo</code>
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose bg-rose/15 p-3 text-xs font-medium text-cream"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-login-email"
              className="block text-sm font-medium text-cream mb-1"
            >
              Owner Email
            </label>
            <input
              id="admin-login-email"
              type="email"
              inputMode="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base sm:text-sm text-cream"
            />
          </div>

          <div>
            <label
              htmlFor="admin-login-password"
              className="block text-sm font-medium text-cream mb-1"
            >
              Password
            </label>
            <input
              id="admin-login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base sm:text-sm text-cream"
            />
          </div>

          <label className="flex min-h-[44px] items-center gap-2.5 text-xs sm:text-sm text-oat cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded accent-gold-bright"
            />
            <span>Remember me for 30 days on this device</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright py-3 text-sm font-bold text-ink shadow-lg hover:brightness-110 disabled:opacity-60 transition"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-oat/80 pt-1">
          <ShieldCheck className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
          <span>Protected by owner allowlist & rate limiting</span>
        </div>
      </div>
    </div>
  );
}
