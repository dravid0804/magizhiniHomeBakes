"use client";

import React from "react";
import dynamic from "next/dynamic";
import { MotionConfig } from "framer-motion";
import { CartProvider } from "@/context/CartContext";
import { UIProvider } from "@/context/UIContext";
import { ToastProvider } from "@/components/ui/Toast";
import { Navbar } from "@/components/layout/Navbar";
import { WhatsAppFab } from "@/components/layout/WhatsAppFab";
import { Footer } from "@/components/layout/Footer";

const CustomCursor = dynamic(
  () => import("@/components/ui/CustomCursor").then((m) => m.CustomCursor),
  { ssr: false }
);

const CartDrawer = dynamic(
  () => import("@/components/layout/CartDrawer").then((m) => m.CartDrawer),
  { ssr: false }
);

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <UIProvider>
        <ToastProvider>
          <CartProvider>
            <a
              href="#main-content"
              className="visually-hidden fixed left-4 top-4 z-[80] rounded-full bg-cream px-4 py-2 text-sm font-bold text-ink shadow-lg"
            >
              Skip to main content
            </a>
            <CustomCursor />
            <div className="storefront-chrome">
              <Navbar />
            </div>
            <main id="main-content" tabIndex={-1} className="relative z-10 flex-1">
              {children}
            </main>
            <div className="storefront-chrome">
              <Footer />
              <CartDrawer />
              <WhatsAppFab />
            </div>
          </CartProvider>
        </ToastProvider>
      </UIProvider>
    </MotionConfig>
  );
}
