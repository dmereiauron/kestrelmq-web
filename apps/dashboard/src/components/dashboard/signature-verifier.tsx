"use client";

import * as React from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  buildVerificationSnippet,
  SNIPPET_LANGUAGES,
  type SignedRequest,
  type SnippetLanguage,
} from "@/lib/signature-snippets";

/** The signed request recorded on the most recent attempt that sent a webhook. */
export function findSignedRequest(
  attempts: readonly { requestPayload?: unknown }[]
): SignedRequest | null {
  for (let i = attempts.length - 1; i >= 0; i--) {
    const signed = (
      attempts[i]?.requestPayload as { signedRequest?: SignedRequest } | null
    )?.signedRequest;
    if (signed && typeof signed.rawBody === "string" && signed.headers) {
      return signed;
    }
  }
  return null;
}

export function SignatureVerifier({ signed }: { signed: SignedRequest | null }) {
  const [language, setLanguage] = React.useState<SnippetLanguage>("node");

  if (!signed) {
    return (
      <p className="rounded-[8px] border border-dashed border-[#242429] px-3 py-5 text-center font-sans text-xs text-text-muted">
        No signed request recorded. Signatures are kept for webhook attempts
        made after this feature was deployed.
      </p>
    );
  }

  const snippet = buildVerificationSnippet(language, signed);

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      toast.success("Snippet copied");
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {signed.rawBodyRedacted && (
        <p role="alert" className="font-sans text-xs text-state-error">
          Sensitive fields in this payload are masked, so the snippet will print
          false. Use the body your receiver got.
        </p>
      )}
      <div className="flex items-center gap-1.5">
        {SNIPPET_LANGUAGES.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={language === item.value}
            onClick={() => setLanguage(item.value)}
            className={cn(
              "rounded-[6px] border px-2.5 py-1 font-mono text-[11px]",
              language === item.value
                ? "border-accent-primary text-accent-primary"
                : "border-[#242429] text-text-secondary"
            )}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void copy()}
          className="ml-auto inline-flex items-center gap-1.5 font-sans text-xs text-text-muted hover:text-text-primary"
        >
          <Copy className="size-3.5" />
          Copy
        </button>
      </div>
      <pre className="overflow-auto rounded-[8px] border border-[#242429] bg-[#18181B] p-3 font-mono text-[11px] text-text-secondary">
        {snippet}
      </pre>
      <p className="font-sans text-xs text-text-muted">
        Set KESTRELMQ_WEBHOOK_SECRET to the workspace signing secret.
      </p>
    </div>
  );
}
