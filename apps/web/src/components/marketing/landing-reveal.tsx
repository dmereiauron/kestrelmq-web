"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Content stays visible without JS; each section animates only once as it enters view. */
export function LandingReveal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current || !("IntersectionObserver" in window) || !Element.prototype.animate) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Set<Animation>();
    const finish = () => {
      for (const animation of animations) animation.cancel();
      animations.clear();
    };
    const onVisibility = () => { if (document.hidden) finish(); };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (preference.matches || document.hidden) continue;
        const container = entry.target.querySelector(":scope > div") ?? entry.target;
        const blocks = Array.from(container.children);
        for (const [index, block] of blocks.entries()) {
          const animation = block.animate(
            [
              { opacity: 0, transform: "translate3d(0, 20px, 0)" },
              { opacity: 1, transform: "translate3d(0, 0, 0)" },
            ],
            { duration: 560, delay: Math.min(index * 65, 160), easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" },
          );
          animations.add(animation);
          void animation.finished.catch(() => {}).then(() => animations.delete(animation));
        }
      }
    }, { threshold: 0, rootMargin: "0px 0px -40px 0px" });
    for (const section of root.current.children) {
      if (section.tagName === "SECTION") observer.observe(section);
    }
    const onPreference = () => { if (preference.matches) finish(); };
    preference.addEventListener("change", onPreference);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      finish();
      preference.removeEventListener("change", onPreference);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  return <div ref={root}>{children}</div>;
}
