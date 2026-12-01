import * as React from "react";
import { ViewTransition } from "react";

/**
 * Subtle page-content transition. Used from `template.tsx` files that sit
 * *inside* persistent layouts, so navbars/sidebars never take part.
 * Native View Transitions drive it where supported; `.kmq-route-fallback`
 * (see globals.css) is the CSS-only fallback elsewhere.
 */
export function RouteTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="kmq-route-enter" exit="kmq-route-exit" default="none">
      <div className="kmq-route-fallback">{children}</div>
    </ViewTransition>
  );
}
