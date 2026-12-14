import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { getCategories, getProducts, getSiteStats, getTags } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminCategoriesClient } from "@/components/admin/AdminCategoriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const session = await getAdminSession();
  if (!session.authenticated) redirect("/admin/login");

  const [categories, tags, products, stats] = await Promise.all([
    getCategories({ includeHidden: true }),
    getTags({ includeHidden: true }),
    getProducts({
      includeUnavailable: true,
      includeUnpublished: true,
      includeArchived: false,
    }),
    getSiteStats(),
  ]);

  return (
    <AdminShell adminEmail={session.email} authMode={session.mode}>
      <AdminCategoriesClient
        initialCategories={categories}
        initialTags={tags}
        initialProducts={products}
        initialStats={stats}
      />
    </AdminShell>
  );
}
