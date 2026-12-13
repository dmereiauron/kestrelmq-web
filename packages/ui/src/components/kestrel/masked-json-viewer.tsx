"use client";

import * as React from "react";
import { Braces, Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../lib/utils";

type JsonTokenType =
  | "key"
  | "string"
  | "event-string"
  | "redacted"
  | "number"
  | "boolean"
  | "null"
  | "punctuation"
  | "whitespace";

interface JsonToken {
  type: JsonTokenType;
  value: string;
}

const JSON_TOKEN_REGEX =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\btrue\b|\bfalse\b|\bnull\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|[{}[\],:]|\s+)/g;

function tokenizeJson(jsonString: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let lastKey = "";
  let match: RegExpExecArray | null;

  JSON_TOKEN_REGEX.lastIndex = 0;
  while ((match = JSON_TOKEN_REGEX.exec(jsonString)) !== null) {
    const raw = match[0];

    if (/^\s+$/.test(raw)) {
      tokens.push({ type: "whitespace", value: raw });
      continue;
    }

    if (raw.startsWith('"')) {
      // Check if this is a JSON object key (followed by optional whitespace + colon)
      const colonIdx = raw.lastIndexOf(":");
      if (colonIdx > 0 && raw.endsWith(":")) {
        const quoteEnd = raw.lastIndexOf('"', colonIdx);
        const keyPart = raw.slice(0, quoteEnd + 1);
        const between = raw.slice(quoteEnd + 1, colonIdx);
        lastKey = keyPart.slice(1, -1);
        tokens.push({ type: "key", value: keyPart });
        if (between) {
          tokens.push({ type: "whitespace", value: between });
        }
        tokens.push({ type: "punctuation", value: ":" });
        continue;
      }

      if (raw.includes("[REDACTED]")) {
        tokens.push({ type: "redacted", value: raw });
      } else if (lastKey === "event") {
        tokens.push({ type: "event-string", value: raw });
      } else {
        tokens.push({ type: "string", value: raw });
      }
      lastKey = "";
      continue;
    }

    if (raw === "true" || raw === "false") {
      tokens.push({ type: "boolean", value: raw });
      lastKey = "";
    } else if (raw === "null") {
      tokens.push({ type: "null", value: raw });
      lastKey = "";
    } else if (/^-?\d/.test(raw)) {
      tokens.push({ type: "number", value: raw });
      lastKey = "";
    } else {
      tokens.push({ type: "punctuation", value: raw });
    }
  }

  return tokens;
}

const TOKEN_CLASS_MAP: Record<JsonTokenType, string> = {
  key: "text-accent-agent",
  "event-string": "text-accent-primary",
  string: "text-state-success",
  redacted:
    "rounded-[3px] bg-state-error-bg px-1 py-px text-state-error ring-1 ring-inset ring-state-error-border",
  number: "text-text-primary",
  boolean: "text-text-primary",
  null: "text-text-muted",
  punctuation: "text-text-secondary",
  whitespace: "",
};

function formatJsonInput(value: unknown, compactLine = false): string {
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return compactLine
        ? JSON.stringify(parsed)
            .replace(/,/g, ", ")
            .replace(/:/g, ": ")
            .replace(/^\{/, "{ ")
            .replace(/\}$/, " }")
        : JSON.stringify(parsed, null, 2);
    } catch {
      return value;
    }
  }
  return compactLine
    ? JSON.stringify(value)
        .replace(/,/g, ", ")
        .replace(/:/g, ": ")
        .replace(/^\{/, "{ ")
        .replace(/\}$/, " }")
    : JSON.stringify(value, null, 2);
}

export function HighlightedJson({
  value,
  compactLine = false,
  className,
}: {
  value: unknown;
  compactLine?: boolean;
  className?: string;
}) {
  const formatted = React.useMemo(
    () => formatJsonInput(value, compactLine),
    [value, compactLine]
  );
  const tokens = React.useMemo(() => tokenizeJson(formatted), [formatted]);

  return (
    <pre
      className={cn(
        "overflow-x-auto font-mono text-[13px] leading-[1.65] whitespace-pre",
        compactLine && "text-xs whitespace-pre-wrap break-all",
        className
      )}
    >
      <code>
        {tokens.map((token, idx) =>
          token.type === "whitespace" ? (
            <React.Fragment key={idx}>{token.value}</React.Fragment>
          ) : (
            <span key={idx} className={TOKEN_CLASS_MAP[token.type]}>
              {token.value}
            </span>
          )
        )}
      </code>
    </pre>
  );
}

export interface MaskedJsonViewerProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** JSON object or raw JSON string to format and highlight */
  data: unknown;
  /** Header path/title (e.g. "delivery_attempts[0].request_payload") */
  title?: string;
  /** Right-aligned badge note in header */
  maskedNote?: string;
  /** Display mode: full block with chrome or compact inline snapshot */
  variant?: "default" | "compact";
  /** Render JSON on a single compact line (used in timeline snapshots) */
  inline?: boolean;
}

export function MaskedJsonViewer({
  data,
  title = "delivery_attempts[0].request_payload",
  maskedNote = "sensitive keys masked",
  variant = "default",
  inline = false,
  className,
  ...props
}: MaskedJsonViewerProps) {
  const [copied, setCopied] = React.useState(false);

  const rawCopyText = React.useMemo(
    () =>
      typeof data === "string"
        ? data
        : JSON.stringify(data, null, inline ? 0 : 2),
    [data, inline]
  );

  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(rawCopyText);
      setCopied(true);
      toast.success("Payload copied to clipboard", {
        description: `${title} · sensitive fields remain [REDACTED].`,
      });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      toast.error("Failed to copy payload");
    }
  }, [rawCopyText, title]);

  if (variant === "compact") {
    return (
      <div
        data-slot="masked-json-viewer"
        data-variant="compact"
        className={cn(
          "flex flex-col gap-1.5 rounded-[6px] border border-border bg-bg-card p-3.5",
          className
        )}
        {...props}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-text-muted">{title}</span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy ${title}`}
            className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[5px] text-text-muted transition-colors hover:bg-bg-hover hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring outline-none"
          >
            {copied ? (
              <span role="status" className="text-xs text-dot-ok">Copied!</span>
            ) : (
              <Copy className="size-3.5" />
            )}
          </button>
        </div>
        <HighlightedJson value={data} compactLine={inline} className="whitespace-pre-wrap wrap-anywhere" />
      </div>
    );
  }

  return (
    <div
      data-slot="masked-json-viewer"
      data-variant="default"
      className={cn(
        "overflow-hidden rounded-[8px] border border-border bg-bg-card",
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-2.5 border-b border-border bg-bg-hover px-4 py-3">
        <Braces className="size-3.5 shrink-0 text-text-muted" />
        <span className="truncate font-mono text-xs text-text-secondary">
          {title}
        </span>
        <div className="flex-1" />
        {maskedNote && (
          <span className="hidden font-mono text-[11px] text-text-muted sm:inline">
            {maskedNote}
          </span>
        )}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${title}`}
          className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-border bg-bg-card px-2.5 font-mono text-[11px] text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring outline-none"
        >
          {copied ? (
            <>
              <Check className="size-3 text-dot-ok" />
              <span className="text-dot-ok">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="size-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="p-5">
        <HighlightedJson value={data} compactLine={inline} />
      </div>
    </div>
  );
}
