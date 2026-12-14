"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  const springX = useSpring(cursorX, { stiffness: 420, damping: 32 });
  const springY = useSpring(cursorY, { stiffness: 420, damping: 32 });

  useEffect(() => {
    const isFine = window.matchMedia("(pointer: fine)").matches;
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isFine || isCoarse || reduced) return;

    const onMove = (e: MouseEvent) => {
      setEnabled(true);
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest("a, button, input, select, textarea, [role='button']")
      );
      setHoverInteractive(interactive);
    };

    const onLeave = () => {
      cursorX.set(-100);
      cursorY.set(-100);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [cursorX, cursorY]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{
        translateX: springX,
        translateY: springY,
      }}
      animate={{
        width: hoverInteractive ? 40 : 26,
        height: hoverInteractive ? 40 : 26,
        borderColor: hoverInteractive
          ? "rgba(208, 125, 103, 0.85)"
          : "rgba(227, 170, 82, 0.72)",
        backgroundColor: hoverInteractive
          ? "rgba(227, 170, 82, 0.14)"
          : "rgba(227, 170, 82, 0.04)",
      }}
      transition={{ duration: 0.18 }}
      className="pointer-events-none fixed left-0 top-0 z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow-[0_0_20px_rgba(227,170,82,0.35)]"
    />
  );
}
