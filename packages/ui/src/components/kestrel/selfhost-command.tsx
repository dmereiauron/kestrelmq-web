"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { SELFHOST_COMMAND } from "../../config/site";

/** Self-hosted one-liner with click-to-copy. */
export function SelfhostCommand() {
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(SELFHOST_COMMAND);
      toast.success("Self-host command copied");
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label="Copy self-hosted install command"
      className="flex w-full items-start gap-2 rounded-[6px] border border-border bg-bg-base px-3 py-2 text-left font-mono text-[11px] leading-[1.6] text-text-secondary transition-colors outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span aria-hidden="true" className="text-accent-primary">
        $
      </span>
      <code className="min-w-0 flex-1 break-words">{SELFHOST_COMMAND}</code>
      <Copy aria-hidden="true" className="mt-0.5 size-3 shrink-0 opacity-60" />
    </button>
  );
}
