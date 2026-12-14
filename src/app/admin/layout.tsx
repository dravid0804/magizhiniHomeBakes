import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: {
    default: "Admin — Magizhini Home Bakes",
    template: "%s | Admin — Magizhini Home Bakes",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div data-studio-workspace="true" className="min-h-screen">
      {children}
    </div>
  );
}
