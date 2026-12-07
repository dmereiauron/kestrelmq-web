"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  Check,
  Code,
  Copy,
  Play,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@kestrelmq/ui/components/ui/button";
import { StatusBadge, type DeliveryStatus } from "@kestrelmq/ui/components/kestrel";
import { DASHBOARD_URL } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";
import { CloudBetaNotice } from "@/components/marketing/cloud-beta-notice";
import { NPM_SDK_URL, PYPI_SDK_URL } from "@/lib/site-url";

type CodeLanguage = "typescript" | "python" | "curl";

const LANGUAGES: {
  id: CodeLanguage;
  label: string;
  registryLabel: string;
  registryUrl: string;
}[] = [
  {
    id: "typescript",
    label: "TypeScript",
    registryLabel: "npm ↗",
    registryUrl: NPM_SDK_URL,
  },
  {
    id: "python",
    label: "Python",
    registryLabel: "PyPI ↗",
    registryUrl: PYPI_SDK_URL,
  },
  {
    id: "curl",
    label: "cURL",
    registryLabel: "API docs",
    registryUrl: "/docs/getting-started/quickstart",
  },
];

const SDK_LANGUAGES = ["typescript", "python"] as const;

const INSTALL_COMMANDS: Record<(typeof SDK_LANGUAGES)[number], string> = {
  typescript: "npm i @kestrelmq/sdk",
  python: "pip install kestrelmq",
};

interface EventPreset {
  id: string;
  file: string;
  pyFile: string;
  event: string;
  payloadSummary: {
    key1: string;
    val1: string;
    key2: string;
    val2: string;
    isVal2Number?: boolean;
  };
  idempotencyKey: string;
  signature: string;
  target: string;
  ingestMs: string;
  deliverMs: string;
}

const EVENT_PRESETS: EventPreset[] = [
  {
    id: "order-paid",
    file: "checkout.service.ts",
    pyFile: "checkout_service.py",
    event: "order.paid",
    payloadSummary: {
      key1: "orderId",
      val1: '"ord_9001"',
      key2: "amount",
      val2: "149.99",
      isVal2Number: true,
    },
    idempotencyKey: "order-paid-ord_9001",
    signature: "v1=9c4e2b8f01d7a63e54c2b8910fe34a19",
    target: "https://api.acme.com/webhooks/orders",
    ingestMs: "9 ms",
    deliverMs: "23.4 ms",
  },
  {
    id: "invoice-failed",
    file: "billing.worker.ts",
    pyFile: "billing_worker.py",
    event: "invoice.payment_failed",
    payloadSummary: {
      key1: "invoiceId",
      val1: '"inv_4418"',
      key2: "attempt",
      val2: "2",
      isVal2Number: true,
    },
    idempotencyKey: "inv-failed-4418-2",
    signature: "v1=4a71d09ce38f120b67e519da8c43f02b",
    target: "https://api.acme-billing.example/webhooks/kestrel",
    ingestMs: "7 ms",
    deliverMs: "18.9 ms",
  },
];

function buildSnippet(preset: EventPreset, lang: CodeLanguage): string {
  const { key1, val1, key2, val2 } = preset.payloadSummary;

  if (lang === "python") {
    return `from kestrelmq import KestrelMQ

mq = KestrelMQ(api_key="kmq_live_...", base_url="http://localhost:8080")
mq.send_event(
    event="${preset.event}",
    payload={"${key1}": ${val1}, "${key2}": ${val2}},
    idempotency_key="${preset.idempotencyKey}",
)`;
  }

  if (lang === "curl") {
    return `curl -X POST "$KESTRELMQ_BASE_URL/v1/events" \\
  -H "Authorization: Bearer $KESTRELMQ_API_KEY" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: ${preset.idempotencyKey}" \\
  -d '{"event":"${preset.event}","payload":{"${key1}":${val1},"${key2}":${val2}}}'`;
  }

  return `import { KestrelClient } from "@kestrelmq/sdk";

const kestrel = new KestrelClient({
  baseUrl: process.env.KESTRELMQ_BASE_URL!,
  apiKey: process.env.KESTRELMQ_API_KEY!,
});

const receipt = await kestrel.events.send({
  event: "${preset.event}",
  payload: { ${key1}: ${val1}, ${key2}: ${val2} },
  idempotencyKey: "${preset.idempotencyKey}",
});`;
}

const KEYWORDS: Record<CodeLanguage, ReadonlySet<string>> = {
  typescript: new Set(["import", "from", "const", "new", "await"]),
  python: new Set(["from", "import", "async", "await", "with", "as"]),
  curl: new Set(["curl"]),
};

const SDK_IDENTIFIERS = new Set([
  "KestrelClient",
  "KestrelMQ",
  "AsyncKestrelMQ",
]);
const CALL_IDENTIFIERS = new Set(["send", "send_event"]);

const TOKEN_PATTERN =
  /(\/\/[^\n]*|#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\$[A-Z_]+)|(\s-{1,2}[A-Za-z][\w-]*)|\b(\d+(?:\.\d+)?)\b|([A-Za-z_][\w]*)/g;

/** Minimal syntax highlighter for the hero snippets (no runtime dependency). */
function highlightCode(code: string, lang: CodeLanguage): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let key = 0;

  for (const match of code.matchAll(TOKEN_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push(code.slice(last, index));
    last = index + match[0].length;

    const [token, comment, str, envVar, flag, num, ident] = match;
    let className: string | undefined;

    if (comment) {
      // `#` only starts a comment in Python; in cURL it never appears outside strings.
      if (lang === "typescript" && comment.startsWith("#")) {
        nodes.push(token);
        continue;
      }
      className = "text-text-muted italic";
    } else if (str) {
      className = "text-state-success";
    } else if (envVar) {
      className = "text-text-primary";
    } else if (flag) {
      className = "text-accent-agent";
    } else if (num) {
      className = "text-text-primary";
    } else if (ident) {
      if (KEYWORDS[lang].has(ident)) className = "text-text-muted";
      else if (SDK_IDENTIFIERS.has(ident)) className = "text-accent-agent";
      else if (CALL_IDENTIFIERS.has(ident))
        className = "font-semibold text-accent-primary";
    }

    nodes.push(
      className ? (
        <span key={key++} className={className}>
          {token}
        </span>
      ) : (
        token
      )
    );
  }

  if (last < code.length) nodes.push(code.slice(last));
  return nodes;
}

export function HeroSection() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const spotlightRef = React.useRef<HTMLDivElement>(null);

  const [presetIdx, setPresetIdx] = React.useState(0);
  const [traceStage, setTraceStage] = React.useState<number>(3);
  const [copied, setCopied] = React.useState(false);
  const [lang, setLang] = React.useState<CodeLanguage>("typescript");

  const preset = EVENT_PRESETS[presetIdx];

  // Smooth cursor-following spotlight (#F59E0B + #38BDF8 at low opacity)
  React.useEffect(() => {
    const section = sectionRef.current;
    const spotlight = spotlightRef.current;
    if (!section || !spotlight) return;

    let rafId = 0;
    let targetX = 0.42;
    let targetY = 0.34;
    let currentX = 0.42;
    let currentY = 0.34;
    let isAnimating = false;

    const tick = () => {
      currentX += (targetX - currentX) * 0.1;
      currentY += (targetY - currentY) * 0.1;

      spotlight.style.setProperty("--spot-x", `${(currentX * 100).toFixed(2)}%`);
      spotlight.style.setProperty("--spot-y", `${(currentY * 100).toFixed(2)}%`);

      if (
        Math.abs(targetX - currentX) > 0.001 ||
        Math.abs(targetY - currentY) > 0.001
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        isAnimating = false;
      }
    };

    const startLoop = () => {
      if (!isAnimating) {
        isAnimating = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      targetY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      startLoop();
    };

    const handlePointerLeave = () => {
      targetX = 0.42;
      targetY = 0.34;
      startLoop();
    };

    section.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    section.addEventListener("pointerleave", handlePointerLeave, {
      passive: true,
    });

    return () => {
      section.removeEventListener("pointermove", handlePointerMove);
      section.removeEventListener("pointerleave", handlePointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Replay trace animation when user triggers simulation or switches preset
  const runTraceSimulation = React.useCallback((nextIdx?: number) => {
    if (typeof nextIdx === "number") {
      setPresetIdx(nextIdx);
    }
    setTraceStage(1);
  }, []);

  React.useEffect(() => {
    if (traceStage >= 3) return;
    const timer = window.setTimeout(() => {
      setTraceStage((prev) => Math.min(3, prev + 1));
    }, 420);
    return () => window.clearTimeout(timer);
  }, [traceStage]);

  const snippet = React.useMemo(() => buildSnippet(preset, lang), [preset, lang]);

  const copyText = React.useCallback(
    async (text: string, message: string, onDone?: () => void) => {
      try {
        await navigator.clipboard.writeText(text);
        toast.success(message);
        onDone?.();
      } catch {
        toast.error("Failed to copy to clipboard");
      }
    },
    []
  );

  const handleCopySdk = React.useCallback(() => {
    void copyText(snippet, "Snippet copied to clipboard", () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }, [copyText, snippet]);

  const badgeStatus: DeliveryStatus =
    traceStage < 3 ? "PENDING" : "DELIVERED";

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden border-b border-border bg-bg-base"
    >
      {/* Interactive Cursor-Following Spotlight (#F59E0B & #38BDF8 low opacity) */}
      <div
        ref={spotlightRef}
        aria-hidden="true"
        style={
          {
            "--spot-x": "42%",
            "--spot-y": "34%",
            background: `
              radial-gradient(640px circle at var(--spot-x) var(--spot-y), rgba(245, 158, 11, 0.13), rgba(245, 158, 11, 0.04) 38%, transparent 72%),
              radial-gradient(520px circle at calc(var(--spot-x) + 12%) calc(var(--spot-y) + 10%), rgba(56, 189, 248, 0.09), transparent 68%)
            `,
          } as React.CSSProperties
        }
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      />

      {/* Subtle Architectural Dot Matrix & Grid Lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(82, 82, 91, 0.55) 1.25px, transparent 1.25px)",
          backgroundSize: "28px 28px",
          maskImage:
            "radial-gradient(ellipse 80% 75% at 50% 38%, #000 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 75% at 50% 38%, #000 35%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "240px 240px",
        }}
      />

      {/* Main Content Container */}
      <div className="relative mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-5 pt-12 pb-14 sm:px-8 md:pt-16 md:pb-20 lg:gap-12 lg:px-12 lg:pt-20 lg:pb-24">
        {/* Top Hero Copy & CTAs */}
        <div className="flex max-w-[820px] flex-col items-start gap-5 sm:gap-6">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-elevated/90 px-3.5 py-1.5">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-dot-ok"
            />
            <span className="font-mono text-[10.5px] text-text-secondary sm:text-[11.5px]">
              MIT Open Source • TypeScript &amp; Python SDKs • Cloud &amp;
              Self-Hosted
            </span>
          </div>

          {/* Headline */}
          <h1 className="font-sans text-[30px] leading-[1.12] font-bold tracking-[-0.03em] text-text-primary sm:text-[42px] lg:text-[50px] lg:leading-[1.08]">
            Webhook and event delivery you can inspect, replay, and self-host.
          </h1>

          {/* Subheadline */}
          <p className="max-w-[680px] font-sans text-[14.5px] leading-[1.65] text-text-secondary sm:text-[16.5px]">
            Commit events to a PostgreSQL transactional outbox, fan them out
            through BullMQ workers to signed HTTP endpoints, Mailgun, or
            Telegram, and buffer inbound Stripe, Shopify, and GitHub webhooks
            during deploys. MIT-licensed — run it on Docker or KestrelMQ Cloud.
          </p>

          {/* CTAs: Deploy with Docker, Live Demo & Read Docs */}
          <div className="flex w-full flex-col gap-3 pt-1 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              nativeButton={false}
              render={<Link href="/docs/getting-started/docker-quickstart" />}
              className="h-11 w-full justify-center gap-2 rounded-[8px] bg-accent-primary px-6 font-sans text-[14px] font-semibold text-[#09090B] hover:bg-accent-primary-hover sm:w-auto sm:text-[14.5px]"
            >
              <Terminal className="size-4" />
              <span>Deploy with Docker</span>
            </Button>

            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`${DASHBOARD_URL}/dashboard/deliveries?demo=1`} />}
              className="h-11 w-full justify-center gap-2 rounded-[8px] border-accent-primary/40 bg-state-warn-bg px-6 font-sans text-[14px] font-semibold text-accent-primary hover:border-accent-primary/70 hover:bg-accent-primary/20 hover:text-accent-primary sm:w-auto sm:text-[14.5px]"
            >
              <Play className="size-3.5 fill-accent-primary text-accent-primary" />
              <span>Live Demo</span>
            </Button>

            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/docs" />}
              className="h-11 w-full justify-center gap-2 rounded-[8px] border-border bg-bg-elevated/70 px-6 font-sans text-[14px] font-semibold text-text-primary hover:bg-bg-hover sm:w-auto sm:text-[14.5px]"
            >
              <BookOpen className="size-4 text-text-secondary" />
              <span>Read Docs</span>
            </Button>
          </div>

          {/* Quick-install pill: follows the selected SDK language */}
          <div className="flex w-full max-w-full flex-wrap items-center gap-1 rounded-[8px] border border-border bg-bg-elevated/80 p-1 font-mono text-[11.5px] sm:w-auto">
            {SDK_LANGUAGES.map((id) => {
              const active = lang === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setLang(id);
                    void copyText(
                      INSTALL_COMMANDS[id],
                      `Copied: ${INSTALL_COMMANDS[id]}`
                    );
                  }}
                  aria-label={`Copy ${INSTALL_COMMANDS[id]}`}
                  className={cn(
                    "inline-flex min-w-0 items-center gap-2 rounded-[6px] px-2.5 py-1.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-bg-card text-text-primary"
                      : "text-text-muted hover:text-text-primary"
                  )}
                >
                  <span className="text-accent-primary">$</span>
                  <span className="truncate">{INSTALL_COMMANDS[id]}</span>
                  <Copy className="size-3 shrink-0 opacity-60" />
                </button>
              );
            })}
          </div>

          <CloudBetaNotice />

          {/* Operational Trust Row */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] text-text-secondary">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-dot-ok"
              />
              At-least-once delivery
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] text-text-secondary">
              <ShieldCheck className="size-3 text-accent-primary" />
              AES-256-GCM at rest
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] text-text-secondary">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-accent-agent"
              />
              MCP native
            </span>
          </div>
        </div>

        {/* Two-Panel Interactive Preview: Left @kestrelmq/sdk | Right Live Delivery Trace */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Left Panel: @kestrelmq/sdk call (clean code pane without floating tech overlays) */}
          <div className="flex flex-col overflow-hidden rounded-[10px] border border-border bg-bg-card shadow-lg lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-elevated px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Code className="size-3.5 shrink-0 text-text-muted" />
                <span className="font-mono text-xs text-text-primary">
                  {lang === "typescript"
                    ? preset.file
                    : lang === "python"
                      ? preset.pyFile
                      : "terminal"}
                </span>
                <span className="font-mono text-[11px] text-text-muted">
                  · {lang === "python" ? "kestrelmq" : lang === "curl" ? "POST /v1/events" : "@kestrelmq/sdk"}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {EVENT_PRESETS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => runTraceSimulation(idx)}
                    className={cn(
                      "rounded-[5px] border px-2 py-0.5 font-mono text-[10.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      presetIdx === idx
                        ? "border-accent-primary/40 bg-state-warn-bg text-accent-primary"
                        : "border-border bg-bg-card text-text-muted hover:text-text-primary"
                    )}
                  >
                    {item.event}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={handleCopySdk}
                  aria-label="Copy SDK code"
                  className="inline-flex size-7 items-center justify-center rounded-[6px] border border-border bg-bg-card text-text-muted transition-colors hover:bg-bg-hover hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {copied ? (
                    <Check className="size-3.5 text-dot-ok" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Code language"
              className="flex items-center gap-1 border-b border-border bg-bg-card px-3 pt-2"
            >
              {LANGUAGES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={lang === item.id}
                  onClick={() => setLang(item.id)}
                  className={cn(
                    "-mb-px rounded-t-[6px] border-b-2 px-3 pb-2 pt-1 font-mono text-[11.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    lang === item.id
                      ? "border-accent-primary text-text-primary"
                      : "border-transparent text-text-muted hover:text-text-primary"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-x-auto p-4 sm:p-5">
              <pre className="font-mono text-[12px] leading-[1.7] text-text-secondary sm:text-[12.5px]">
                <code>{highlightCode(snippet, lang)}</code>
              </pre>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border bg-bg-elevated/60 px-4 py-2 font-mono text-[11px] sm:px-5">
              <span className="truncate text-text-muted">
                {lang === "curl" ? (
                  <>
                    <span className="text-text-secondary">No SDK required</span>{" "}
                    · plain HTTPS + JSON
                  </>
                ) : (
                  <>
                    <span className="text-accent-primary">$</span>{" "}
                    <span className="text-text-secondary">
                      {INSTALL_COMMANDS[lang]}
                    </span>
                  </>
                )}
              </span>
              <a
                href={LANGUAGES.find((l) => l.id === lang)?.registryUrl}
                target={lang === "curl" ? undefined : "_blank"}
                rel={lang === "curl" ? undefined : "noopener noreferrer"}
                className="shrink-0 text-text-muted transition-colors hover:text-text-primary"
              >
                {LANGUAGES.find((l) => l.id === lang)?.registryLabel}
              </a>
            </div>
          </div>

          {/* Right Panel: Live Delivery Trace (202 Accepted -> X-KestrelMQ-Signature: v1=... -> DELIVERED) */}
          <div className="flex flex-col overflow-hidden rounded-[10px] border border-border bg-bg-card shadow-lg lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-elevated px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Activity className="size-3.5 shrink-0 text-accent-primary" />
                <span className="font-mono text-xs text-text-primary">
                  Interactive delivery example
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => runTraceSimulation()}
                  className="inline-flex h-6 items-center gap-1 rounded-[5px] border border-border bg-bg-card px-2 font-mono text-[10.5px] text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Play className="size-2.5 text-accent-primary" />
                  <span>Replay</span>
                </button>
                <StatusBadge status={badgeStatus} size="sm" />
              </div>
            </div>

            <div className="flex flex-1 flex-col divide-y divide-border">
              {/* Step 1: 202 Accepted */}
              <div
                className={cn(
                  "flex flex-col gap-1.5 px-4 py-3.5 transition-opacity duration-300 sm:px-5",
                  traceStage >= 1 ? "opacity-100" : "opacity-40"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full bg-dot-ok"
                    />
                    <span className="font-mono text-xs font-medium text-text-primary">
                      POST /v1/events
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-[5px] border border-state-success-border bg-state-success-bg px-2 py-0.5 font-mono text-[11px] text-state-success">
                      202 Accepted
                    </span>
                    <span className="font-mono text-[11px] text-text-muted">
                      {preset.ingestMs} · illustrative
                    </span>
                  </div>
                </div>
                <p className="pl-4.5 font-mono text-[11px] text-text-muted">
                  Schema validated · Idempotency-Key locked · Enqueued to BullMQ
                </p>
              </div>

              {/* Step 2: HMAC Signature */}
              <div
                className={cn(
                  "flex flex-col gap-1.5 px-4 py-3.5 transition-opacity duration-300 sm:px-5",
                  traceStage >= 2 ? "opacity-100" : "opacity-35"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        traceStage >= 2 ? "bg-accent-primary" : "bg-dot-idle"
                      )}
                    />
                    <span className="font-mono text-xs font-medium text-text-primary">
                      Worker · Sign &amp; Dispatch
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-text-muted">
                    HMAC-SHA256
                  </span>
                </div>
                <div className="ml-4.5 overflow-x-auto rounded-[6px] border border-border bg-bg-base px-3 py-1.5 font-mono text-[11px]">
                  <span className="text-text-muted">
                    X-KestrelMQ-Signature:{" "}
                  </span>
                  <span className="text-accent-primary">{preset.signature}</span>
                </div>
              </div>

              {/* Step 3: DELIVERED */}
              <div
                className={cn(
                  "flex flex-col gap-1.5 px-4 py-3.5 transition-opacity duration-300 sm:px-5",
                  traceStage >= 3 ? "opacity-100" : "opacity-35"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        traceStage >= 3 ? "bg-dot-ok" : "bg-dot-idle"
                      )}
                    />
                    <span className="truncate font-mono text-xs font-medium text-text-primary">
                      {preset.target}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={traceStage >= 3 ? "DELIVERED" : "PENDING"}
                      showDot={false}
                      size="sm"
                    />
                    <span className="font-mono text-[11px] text-text-muted">
                      {traceStage >= 3 ? `${preset.deliverMs} · illustrative` : "…"}
                    </span>
                  </div>
                </div>
                <p className="pl-4.5 font-mono text-[11px] text-text-muted">
                  200 OK · delivery_attempts[0] persisted with [REDACTED] secrets
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
