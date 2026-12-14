import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { getSiteStats } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getAdminSession();
  if (!session.authenticated) redirect("/admin/login");

  const stats = await getSiteStats();

  return (
    <AdminShell adminEmail={session.email} authMode={session.mode}>
      <AdminSettingsClient initialStats={stats} />
    </AdminShell>
  );
}
