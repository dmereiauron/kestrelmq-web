"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { observeScrollReveal } from "@/lib/scroll-reveal";

export function LandingReveal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!root.current) return;
    const blocks = Array.from(root.current.children).flatMap(section => {
      const container = section.querySelector(":scope > div");
      if (!container) return [];
      // Cards enter independently instead of playing an entire tall section offscreen.
      return Array.from(container.children).flatMap(block =>
        block.classList.contains("grid") ? Array.from(block.children) : [block],
      );
    });
    return observeScrollReveal(blocks);
  }, []);
  return <div ref={root}>{children}</div>;
}
