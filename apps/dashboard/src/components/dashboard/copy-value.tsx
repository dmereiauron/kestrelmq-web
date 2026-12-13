"use client";

import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";

export function CopyValue({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      aria-label={label}
      className="inline-flex h-7 shrink-0 items-center justify-center rounded-md px-1.5 text-xs text-text-secondary hover:bg-[#242429] hover:text-text-primary"
      onClick={async (event) => {
        event.stopPropagation();
        window.clearTimeout(timer.current);
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          timer.current = window.setTimeout(() => setCopied(false), 1600);
        } catch {
          setCopied(false);
          toast.error("Could not copy to clipboard");
        }
      }}
    >
      <span role="status">{copied ? "Copied!" : <Copy className="size-3.5" />}</span>
    </button>
  );
}
