import React from "react";
import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { AdminPanelClient } from "@/components/admin/AdminPanelClient";

export const metadata: Metadata = {
  title: "Owner Admin Panel",
  description: `Manage products, order requests, reviews, and site statistics for ${BRAND.name}.`,
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPanelClient />;
}
