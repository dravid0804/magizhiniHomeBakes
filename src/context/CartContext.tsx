"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem } from "@/types";
import {
  calculateKgCost,
  formatKgVariantLabel,
  roundWeightKg,
} from "@/lib/utils";

const STORAGE_KEY = "magizhini_home_bakes_basket_v1";

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  addItem: (item: Omit<CartItem, "key">) => void;
  updateQuantity: (key: string, quantity: number) => void;
  updateWeightKg: (key: string, weightKg: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  hydrated: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CartItem[];
          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        }
      } catch {
        // Ignore storage access errors in private browsing
      } finally {
        setHydrated(true);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((o) => !o), []);

  const addItem = useCallback((incoming: Omit<CartItem, "key">) => {
    if (
      incoming.pricingType === "per_kg" &&
      typeof incoming.pricePerKg === "number" &&
      incoming.pricePerKg > 0 &&
      typeof incoming.weightKg === "number" &&
      incoming.weightKg > 0
    ) {
      const rate = incoming.pricePerKg;
      const key = `${incoming.productId}::per_kg::${(incoming.notes || "").trim()}`;
      const addedWeight = incoming.weightKg * Math.max(1, incoming.quantity);
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const next = [...prev];
          const prevWeight = next[idx].weightKg ?? 0.5;
          const nextWeight = roundWeightKg(prevWeight + addedWeight);
          next[idx] = {
            ...next[idx],
            pricingType: "per_kg",
            pricePerKg: rate,
            weightKg: nextWeight,
            quantity: 1,
            unitPrice: calculateKgCost(rate, nextWeight),
            variantLabel: formatKgVariantLabel(nextWeight, rate),
          };
          return next;
        }
        const initialWeight = roundWeightKg(addedWeight);
        return [
          ...prev,
          {
            ...incoming,
            key,
            pricingType: "per_kg",
            pricePerKg: rate,
            weightKg: initialWeight,
            quantity: 1,
            unitPrice: calculateKgCost(rate, initialWeight),
            variantLabel: formatKgVariantLabel(initialWeight, rate),
          },
        ];
      });
      return;
    }

    const key = `${incoming.productId}::${incoming.variantLabel}::${(incoming.notes || "").trim()}`;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(50, next[idx].quantity + incoming.quantity),
        };
        return next;
      }
      return [...prev, { ...incoming, key }];
    });
  }, []);

  const updateWeightKg = useCallback((key: string, weightKg: number) => {
    if (weightKg < 0.1) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    const nextWeight = roundWeightKg(weightKg);
    setItems((prev) =>
      prev.map((i) => {
        if (i.key !== key) return i;
        const rate = i.pricePerKg || i.unitPrice;
        return {
          ...i,
          weightKg: nextWeight,
          quantity: 1,
          unitPrice: calculateKgCost(rate, nextWeight),
          variantLabel: formatKgVariantLabel(nextWeight, rate),
        };
      })
    );
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.key === key ? { ...i, quantity: Math.min(50, quantity) } : i
      )
    );
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addItem,
      updateQuantity,
      updateWeightKg,
      removeItem,
      clearCart,
      totalItems,
      subtotal,
      hydrated,
    }),
    [
      items,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addItem,
      updateQuantity,
      updateWeightKg,
      removeItem,
      clearCart,
      totalItems,
      subtotal,
      hydrated,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
