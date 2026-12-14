import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { getCategories, getProducts, getTags } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const session = await getAdminSession();
  if (!session.authenticated) redirect("/admin/login");

  const [params, products, categories, tags] = await Promise.all([
    searchParams,
    getProducts({
      includeUnavailable: true,
      includeUnpublished: true,
      includeArchived: true,
    }),
    getCategories({ includeHidden: true }),
    getTags({ includeHidden: true }),
  ]);

  return (
    <AdminShell adminEmail={session.email} authMode={session.mode}>
      <AdminProductsClient
        initialProducts={products}
        initialCategories={categories}
        initialTags={tags}
        initialOpenNew={params.new === "1"}
      />
    </AdminShell>
  );
}
