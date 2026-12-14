"use client";

import React from "react";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/config/brand";
import { useCart } from "@/context/CartContext";
import { useUI } from "@/context/UIContext";
import { cn } from "@/lib/utils";

export function WhatsAppFab() {
  const { isDrawerOpen } = useCart();
  const { mobileMenuOpen, stickyBarActive, keyboardOpen } = useUI();

  if (isDrawerOpen || mobileMenuOpen || keyboardOpen) {
    return null;
  }

  return (
    <motion.a
      href={buildWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Magizhini Home Bakes on WhatsApp"
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.06, y: -2 }}
      whileTap={{ scale: 0.95 }}
      style={{
        bottom: stickyBarActive
          ? "calc(88px + env(safe-area-inset-bottom))"
          : "calc(16px + env(safe-area-inset-bottom))",
        right: "calc(16px + env(safe-area-inset-right))",
      }}
      className={cn(
        "fixed z-[var(--z-fab)] inline-flex items-center justify-center rounded-full border-2 border-cream/65 bg-leaf-badge text-sm font-semibold text-cream shadow-2xl glass-bar transition-all duration-200 hover:brightness-110",
        "h-14 w-14 lg:h-auto lg:w-auto lg:gap-2 lg:px-4 lg:py-3"
      )}
    >
      <MessageCircle className="h-6 w-6 lg:h-5 lg:w-5 shrink-0 fill-cream/15" aria-hidden="true" />
      <span className="hidden lg:inline">WhatsApp Us</span>
    </motion.a>
  );
}
