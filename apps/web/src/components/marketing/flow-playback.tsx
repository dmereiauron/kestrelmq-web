"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Play } from "lucide-react";
import { useReducedMotion } from "@kestrelmq/ui/hooks/use-reduced-motion";

export function FlowPlayback({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const [running, setRunning] = useState(false);
  const [complete, setComplete] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function route() {
    if (reduce) {
      setComplete(true);
      return;
    }
    setComplete(false);
    setRunning(true);
    timer.current = setTimeout(() => {
      setRunning(false);
      setComplete(true);
    }, 1400);
  }

  return (
    <div
      className="w-full self-start overflow-hidden rounded-xl border border-border bg-bg-card"
      data-flow-running={running && !reduce}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <span className="flex items-center gap-2 font-mono text-[11px] text-text-secondary">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-primary" />
          order.paid
        </span>
        <button
          type="button"
          onClick={route}
          disabled={running && !reduce}
          className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs text-text-secondary outline-none transition-colors hover:bg-bg-hover hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent-primary disabled:opacity-50"
        >
          <Play aria-hidden="true" className="size-3" />
          {running && !reduce ? "Routing…" : "Run example"}
        </button>
      </div>
      <div className="px-5 sm:px-4">{children}</div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-[11px] text-text-muted">
        <span role="status" aria-live="polite">
          {running && !reduce ? "Event in transit" : complete ? "Delivered to Echo Sink" : "Persist → queue → deliver"}
        </span>
        <span>Simulated event</span>
      </div>
    </div>
  );
}
