"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/** Re-mounts on every pathname change so the enter animation replays on the content pane only. */
export function RouteEnter({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="animate-route-enter">
      {children}
    </div>
  );
}
