"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

interface UIContextValue {
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  stickyBarActive: boolean;
  setStickyBarActive: (active: boolean) => void;
  keyboardOpen: boolean;
}

const UIContext = createContext<UIContextValue | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpenState] = useState(false);
  const [stickyBarActive, setStickyBarActive] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const setMobileMenuOpen = useCallback((open: boolean) => {
    setMobileMenuOpenState(open);
  }, []);

  // Detect virtual keyboard on touch devices via visualViewport & focusin/out
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const checkViewport = () => {
      const isSmall = window.innerWidth < 1024;
      const diff = window.innerHeight - vv.height;
      setKeyboardOpen(isSmall && diff > 140);
    };

    vv.addEventListener("resize", checkViewport);
    return () => vv.removeEventListener("resize", checkViewport);
  }, []);

  const value = useMemo(
    () => ({
      mobileMenuOpen,
      setMobileMenuOpen,
      stickyBarActive,
      setStickyBarActive,
      keyboardOpen,
    }),
    [mobileMenuOpen, setMobileMenuOpen, stickyBarActive, keyboardOpen]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used within UIProvider");
  return ctx;
}
