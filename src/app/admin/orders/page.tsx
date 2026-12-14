import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { getAdminOrders } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await getAdminSession();
  if (!session.authenticated) redirect("/admin/login");

  const orders = await getAdminOrders();

  return (
    <AdminShell adminEmail={session.email} authMode={session.mode}>
      <AdminOrdersClient initialOrders={orders} />
    </AdminShell>
  );
}
