import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const session = await getAdminSession();
  if (!session.authenticated) redirect("/admin/login");

  return (
    <AdminShell adminEmail={session.email} authMode={session.mode}>
      <AdminProductsClient />
    </AdminShell>
  );
}
