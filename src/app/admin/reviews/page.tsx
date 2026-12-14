import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { getAllReviews } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminReviewsClient } from "@/components/admin/AdminReviewsClient";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const session = await getAdminSession();
  if (!session.authenticated) redirect("/admin/login");

  const reviews = await getAllReviews();

  return (
    <AdminShell adminEmail={session.email} authMode={session.mode}>
      <AdminReviewsClient initialReviews={reviews} />
    </AdminShell>
  );
}
