"use client";

import * as React from "react";
import { Check, Code2, Copy } from "lucide-react";
import { toast } from "sonner";
import { KESTREL_API_URL } from "@kestrelmq/api-client";
import { cn } from "@kestrelmq/ui/lib/utils";

type Language = "typescript" | "python" | "curl";

const LANGUAGES: { id: Language; label: string; install: string | null }[] = [
  { id: "typescript", label: "TypeScript", install: "npm install @kestrelmq/sdk" },
  { id: "python", label: "Python", install: "pip install kestrelmq" },
  { id: "curl", label: "cURL", install: null },
];

const LANGUAGE_STORAGE_KEY = "kmq:snippet-language";

// The chosen language is shared by every snippet on the page and remembered per browser.
let memoryLanguage: Language = "typescript";
const languageListeners = new Set<() => void>();

function isLanguage(value: unknown): value is Language {
  return value === "typescript" || value === "python" || value === "curl";
}

function readLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(stored)) return stored;
  } catch {
    // Storage unavailable (private mode); fall back to memory.
  }
  return memoryLanguage;
}

function writeLanguage(next: Language) {
  memoryLanguage = next;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
  } catch {
    // Ignore storage failures; memory still holds the choice.
  }
  languageListeners.forEach((listener) => listener());
}

function subscribeLanguage(listener: () => void): () => void {
  languageListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    languageListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const DEFAULT_PAYLOAD: Record<string, unknown> = {
  orderId: "ord_9812",
  amount: 4900,
};

function indentBlock(text: string, spaces: number): string {
  const pad = " ".repeat(spaces);
  return text
    .split("\n")
    .map((line, i) => (i === 0 ? line : pad + line))
    .join("\n");
}

/** Renders a JSON value as a Python literal (`True` / `False` / `None`). */
function toPython(value: unknown, depth = 0): string {
  const pad = "    ".repeat(depth + 1);
  const close = "    ".repeat(depth);
  if (value === null || value === undefined) return "None";
  if (value === true) return "True";
  if (value === false) return "False";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "None";
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    return `[\n${value.map((v) => pad + toPython(v, depth + 1)).join(",\n")},\n${close}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return "{}";
  return `{\n${entries
    .map(([k, v]) => `${pad}${JSON.stringify(k)}: ${toPython(v, depth + 1)}`)
    .join(",\n")},\n${close}}`;
}

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

function buildCode(
  lang: Language,
  event: string,
  payload: Record<string, unknown>,
  idempotencyKey: string | undefined
): string {
  if (lang === "python") {
    return `import os
from kestrelmq import KestrelMQ

mq = KestrelMQ(
    api_key=os.environ["KESTRELMQ_API_KEY"],
    base_url=os.environ["KESTRELMQ_BASE_URL"],
)
receipt = mq.send_event(
    event=${JSON.stringify(event)},
    payload=${indentBlock(toPython(payload), 4)},${
      idempotencyKey
        ? `\n    idempotency_key=${JSON.stringify(idempotencyKey)},`
        : ""
    }
)
print(receipt["eventId"], receipt["deliveryIds"])`;
  }

  if (lang === "curl") {
    const body = JSON.stringify({ event, payload });
    return `curl -X POST "$KESTRELMQ_BASE_URL/v1/events" \\
  -H "Authorization: Bearer $KESTRELMQ_API_KEY" \\
  -H "Content-Type: application/json" \\${
    idempotencyKey ? `\n  -H ${shellQuote(`Idempotency-Key: ${idempotencyKey}`)} \\` : ""
  }
  -d ${shellQuote(body)}`;
  }

  return `import { KestrelClient } from "@kestrelmq/sdk";

const kestrel = new KestrelClient({
  baseUrl: process.env.KESTRELMQ_BASE_URL!,
  apiKey: process.env.KESTRELMQ_API_KEY!,
});

const receipt = await kestrel.events.send({
  event: ${JSON.stringify(event)},
  payload: ${indentBlock(JSON.stringify(payload, null, 2), 2)},${
    idempotencyKey ? `\n  idempotencyKey: ${JSON.stringify(idempotencyKey)},` : ""
  }
});
console.log(receipt.eventId, receipt.deliveryIds);`;
}

export interface SdkQuickstartSnippetProps {
  /** Full plaintext key, only right after minting. Prefilled into the env block. */
  apiKey?: string | null;
  /** Masked prefix of an existing key (`kmq_live_ab12…`), used when no plaintext key is available. */
  keyPrefix?: string | null;
  event?: string;
  payload?: Record<string, unknown> | null;
  idempotencyKey?: string | null;
  title?: string;
  description?: React.ReactNode;
  className?: string;
}

/** Copyable TypeScript / Python / cURL snippet for `POST /v1/events`, prefilled for this workspace. */
export function SdkQuickstartSnippet({
  apiKey,
  keyPrefix,
  event = "order.paid",
  payload,
  idempotencyKey,
  title = "Send events from your code",
  description,
  className,
}: SdkQuickstartSnippetProps) {
  const lang = React.useSyncExternalStore(
    subscribeLanguage,
    readLanguage,
    () => "typescript" as Language
  );
  const [copied, setCopied] = React.useState<string | null>(null);

  const keyValue =
    apiKey?.trim() ||
    (keyPrefix ? `${keyPrefix.split(/[•…*.]/)[0]}...` : "kmq_live_...");
  const envText = `KESTRELMQ_API_KEY=${keyValue}\nKESTRELMQ_BASE_URL=${KESTREL_API_URL}`;
  const code = buildCode(
    lang,
    event.trim() || "order.paid",
    payload ?? DEFAULT_PAYLOAD,
    idempotencyKey?.trim() || undefined
  );
  const install = LANGUAGES.find((l) => l.id === lang)?.install ?? null;

  async function copy(id: string, text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      window.setTimeout(() => setCopied((c) => (c === id ? null : c)), 1500);
      toast.success(`${label} copied to clipboard`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}`);
    }
  }

  const copyButton = (id: string, text: string, label: string) => (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={() => void copy(id, text, label)}
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-[6px] border border-[#242429] bg-[#101012] text-text-muted transition-colors hover:text-text-primary"
    >
      {copied === id ? (
        <Check className="size-3.5 text-state-success" />
      ) : (
        <Copy className="size-3.5" />
      )}
    </button>
  );

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-[12px] border border-[#242429] bg-[#101012] p-4",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex items-center gap-2 font-sans text-[13.5px] font-semibold text-text-primary">
            <Code2 className="size-3.5 text-accent-primary" />
            {title}
          </span>
          <span className="font-sans text-xs text-text-muted">
            {description ?? (
              <>
                Official SDKs: <code className="font-mono">@kestrelmq/sdk</code>{" "}
                (npm) and <code className="font-mono">kestrelmq</code> (PyPI).
              </>
            )}
          </span>
        </div>
        <div
          role="tablist"
          aria-label="Snippet language"
          className="inline-flex items-center gap-0.5 rounded-[8px] border border-[#242429] bg-[#18181B] p-[3px]"
        >
          {LANGUAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={lang === item.id}
              onClick={() => writeLanguage(item.id)}
              className={cn(
                "rounded-[6px] px-2.5 py-1 font-mono text-[11px] transition-colors",
                lang === item.id
                  ? "bg-[#101012] font-medium text-accent-primary"
                  : "text-text-muted hover:text-text-primary"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {install && (
        <div className="flex items-center gap-2 rounded-[8px] border border-[#242429] bg-[#18181B] px-3 py-1.5">
          <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-text-primary">
            <span className="text-accent-primary">$</span> {install}
          </code>
          {copyButton("install", install, "Install command")}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-[8px] border border-[#242429] bg-[#18181B] px-3 py-2">
        <pre className="min-w-0 flex-1 overflow-x-auto font-mono text-[11.5px] leading-[1.6] text-text-secondary">
          {envText}
        </pre>
        {copyButton("env", envText, "Environment variables")}
      </div>

      <div className="relative">
        <pre className="max-h-[320px] overflow-auto rounded-[8px] border border-[#242429] bg-[#18181B] p-3 pr-11 font-mono text-[11.5px] leading-[1.6] text-text-secondary">
          {code}
        </pre>
        <div className="absolute top-2 right-2">
          {copyButton("code", code, "Snippet")}
        </div>
      </div>
    </div>
  );
}
