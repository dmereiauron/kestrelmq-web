"use client";
import * as React from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { SlidingTabs } from "@kestrelmq/ui/components/sliding-tabs";
import { useReducedMotion } from "@kestrelmq/ui/hooks/use-reduced-motion";
import { Button } from "@kestrelmq/ui/components/ui/button";
import { StatusBadge } from "@kestrelmq/ui/components/kestrel";
import { DASHBOARD_URL } from "@kestrelmq/ui/config/site";
import { CloudBetaNotice } from "@/components/marketing/cloud-beta-notice";
import { NPM_SDK_URL, PYPI_SDK_URL } from "@/lib/site-url";
type CodeLanguage = "typescript" | "python" | "curl";

const LANGUAGES: {
  id: CodeLanguage;
  label: string;
  registryLabel: string;
  registryUrl: string;
}[] = [{
  id: "typescript",
  label: "TypeScript",
  registryLabel: "npm ↗",
  registryUrl: NPM_SDK_URL,
}, {
  id: "python",
  label: "Python",
  registryLabel: "PyPI ↗",
  registryUrl: PYPI_SDK_URL,
}, {
  id: "curl",
  label: "cURL",
  registryLabel: "API docs",
  registryUrl: "/docs/getting-started/quickstart",
}];

const INSTALL_COMMANDS: Record<"typescript" | "python", string> = {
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

const EVENT_PRESETS: EventPreset[] = [{
  id: "order-paid",
  file: "checkout.service.ts",
  pyFile: "checkout_service.py",
  event: "order.paid",

  payloadSummary: {
    key1: "orderId",
    val1: "\"ord_9001\"",
    key2: "amount",
    val2: "149.99",
    isVal2Number: true,
  },

  idempotencyKey: "order-paid-ord_9001",
  signature: "v1=9c4e2b8f01d7a63e54c2b8910fe34a19",
  target: "https://api.acme.com/webhooks/orders",
  ingestMs: "9 ms",
  deliverMs: "23.4 ms",
}, {
  id: "invoice-failed",
  file: "billing.worker.ts",
  pyFile: "billing_worker.py",
  event: "invoice.payment_failed",

  payloadSummary: {
    key1: "invoiceId",
    val1: "\"inv_4418\"",
    key2: "attempt",
    val2: "2",
    isVal2Number: true,
  },

  idempotencyKey: "inv-failed-4418-2",
  signature: "v1=4a71d09ce38f120b67e519da8c43f02b",
  target: "https://api.acme-billing.example/webhooks/kestrel",
  ingestMs: "7 ms",
  deliverMs: "18.9 ms",
}];

function buildSnippet(preset: EventPreset, lang: CodeLanguage): string {
  const {
    key1,
    val1,
    key2,
    val2,
  } = preset.payloadSummary;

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

const SDK_IDENTIFIERS = new Set(["KestrelClient", "KestrelMQ", "AsyncKestrelMQ"]);
const CALL_IDENTIFIERS = new Set(["send", "send_event"]);
const TOKEN_PATTERN = /(\/\/[^\n]*|#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\$[A-Z_]+)|(\s-{1,2}[A-Za-z][\w-]*)|\b(\d+(?:\.\d+)?)\b|([A-Za-z_][\w]*)/g;

/** Minimal syntax highlighter for the hero snippets (no runtime dependency). */
function highlightCode(code: string, lang: CodeLanguage): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let key = 0;

  for (const match of code.matchAll(TOKEN_PATTERN)) {
    const index = match.index ?? 0;

    if (index > last)
      nodes.push(code.slice(last, index));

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
      if (KEYWORDS[lang].has(ident))
        className = "text-text-muted";
      else if (SDK_IDENTIFIERS.has(ident))
        className = "text-accent-agent";
      else if (CALL_IDENTIFIERS.has(ident))
        className = "font-semibold text-accent-primary";
    }

    nodes.push(className ? (<span key={key++} className={className}>
      {token}
    </span>) : token);
  }

  if (last < code.length)
    nodes.push(code.slice(last));

  return nodes;
}

export function HeroSection() {
  const reduce = useReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const spotlightRef = React.useRef<HTMLDivElement>(null);
  const [presetIdx, setPresetIdx] = React.useState(0);
  const [traceStage, setTraceStage] = React.useState<number>(3);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied)
      return;

    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const [lang, setLang] = React.useState<CodeLanguage>("typescript");
  const preset = EVENT_PRESETS[presetIdx];

  // A fixed gradient moves as one composited layer; preference/visibility changes stop work.
  React.useEffect(() => {
    const section = sectionRef.current;
    const spotlight = spotlightRef.current;

    if (!section || !spotlight)
      return;

    const media = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    let visible = false;
    let frame = 0;

    const reset = () => {
      cancelAnimationFrame(frame);
      spotlight.style.transform = "translate3d(0,0,0)";
      spotlight.style.willChange = "auto";
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;

      if (!visible)
        reset();
    });

    observer.observe(section);

    const move = (event: PointerEvent) => {
      if (!media.matches || !visible || document.hidden)
        return;

      cancelAnimationFrame(frame);
      const rect = section.getBoundingClientRect();
      const x = event.clientX - rect.left - 360;
      const y = event.clientY - rect.top - 360;

      frame = requestAnimationFrame(() => {
        spotlight.style.willChange = "transform";
        spotlight.style.transform = `translate3d(${x}px,${y}px,0)`;
      });
    };

    section.addEventListener("pointermove", move, {
      passive: true,
    });

    section.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", reset);
    media.addEventListener("change", reset);

    return () => {
      reset();
      observer.disconnect();
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", reset);
      media.removeEventListener("change", reset);
    };
  }, []);

  // Replay trace animation when user triggers simulation or switches preset
  const runTraceSimulation = React.useCallback((nextIdx?: number) => {
    if (typeof nextIdx === "number") {
      setPresetIdx(nextIdx);
    }

    setTraceStage(reduce ? 3 : 1);
  }, [reduce]);

  React.useEffect(() => {
    if (traceStage >= 3 || reduce)
      return;

    const timer = window.setTimeout(() => {
      setTraceStage(prev => Math.min(3, prev + 1));
    }, 420);

    return () => window.clearTimeout(timer);
  }, [traceStage, reduce]);

  const snippet = React.useMemo(() => buildSnippet(preset, lang), [preset, lang]);

  const copyText = React.useCallback(async (text: string, message: string, onDone?: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
      onDone?.();
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  }, []);

  const traceComplete = reduce || traceStage >= 3;

  return (
    <section ref={sectionRef} className="relative overflow-hidden border-b border-border bg-bg-base">
      <div
        ref={spotlightRef}
        aria-hidden="true"
        className="kmq-hero-spotlight pointer-events-none absolute left-0 top-0 h-[720px] w-[720px]"
        style={{
          background: "radial-gradient(circle, rgba(245,158,11,.09), transparent 68%)",
        }} />
      <div
        className="relative mx-auto flex max-w-[1440px] flex-col gap-8 px-5 py-12 sm:px-8 md:py-20 lg:px-12">
        <div className="flex max-w-3xl flex-col items-start gap-5">
          <p className="font-mono text-xs uppercase tracking-wider text-accent-primary">MIT open source</p>
          <h1 className="text-[34px] font-semibold leading-[1.1] tracking-tight sm:text-5xl">Webhook delivery you can inspect, replay, and self-host.</h1>
          <p className="max-w-2xl text-base leading-relaxed text-text-secondary">Keep delivery work out of your request handlers, with durable event routing and a clear trail when receivers fail.</p>
          <div className="flex flex-wrap gap-3">
            <Button nativeButton={false} render={<Link href="/docs/getting-started/docker-quickstart" />}>Self-host KestrelMQ</Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`${DASHBOARD_URL}/dashboard/deliveries?demo=1`} />}>Live Demo</Button>
          </div>
          <CloudBetaNotice />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-border bg-bg-card">
            <div className="border-b border-border p-3">
              <SlidingTabs
                id="hero-language"
                label="Code language"
                value={lang}
                onChange={setLang}
                options={LANGUAGES.map(item => ({
                  value: item.id,
                  label: item.label,
                }))} />
            </div>
            <div
              id="hero-language-panel"
              role="tabpanel"
              aria-labelledby={`hero-language-${lang}`}
              tabIndex={0}
              className="min-h-[320px] overflow-x-auto p-5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary">
              <pre className="font-mono text-xs leading-7 text-text-secondary"><code>{highlightCode(snippet, lang)}</code></pre>
            </div>
            <div
              className="flex items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-text-secondary">
              <code>{lang === "curl" ? "Set KESTRELMQ_BASE_URL and KESTRELMQ_API_KEY" : INSTALL_COMMANDS[lang]}</code>
              <button
                type="button"
                aria-label="Copy SDK code"
                onClick={() => void copyText(snippet, "Snippet copied", () => setCopied(true))}
                className="rounded p-2 outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent-primary">{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</button>
            </div>
          </div>
          <div className="flex flex-col rounded-xl border border-border bg-bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
              <h2 className="text-sm font-medium">Interactive delivery example</h2>
              <button
                type="button"
                onClick={() => runTraceSimulation()}
                className="rounded-md border border-border px-3 py-1 text-xs text-accent-primary outline-none focus-visible:ring-2 focus-visible:ring-accent-primary">Replay example</button>
            </div>
            <label className="flex items-center justify-between gap-3 px-5 pt-4 text-xs text-text-secondary">Event<select
                value={presetIdx}
                onChange={event => runTraceSimulation(Number(event.target.value))}
                className="rounded border border-border bg-bg-base p-2">{EVENT_PRESETS.map((item, index) => <option key={item.id} value={index}>{item.event}</option>)}</select></label>
            <ol className="flex-1 divide-y divide-border p-5 text-xs text-text-secondary">
              <li className="py-4"><span className="text-accent-primary">202 Accepted</span><p className="mt-2">Event persisted · matched delivery queued</p><span className="font-mono">{preset.ingestMs}· illustrative latency</span></li>
              <li className={`py-4 ${!reduce && traceStage < 2 ? "opacity-40" : ""}`}><span className="text-text-primary">Worker signs and dispatches</span><p className="mt-2 break-all font-mono">X-KestrelMQ-Signature: {preset.signature}…</p></li>
              <li className={`py-4 ${!traceComplete ? "opacity-40" : ""}`}><span className="text-text-primary">{preset.target}</span><div className="mt-2 flex items-center gap-3">
                  <StatusBadge status={traceComplete ? "DELIVERED" : "PENDING"} size="sm" />
                  <span>{traceComplete ? preset.deliverMs : "…"}· illustrative latency</span>
                </div></li>
            </ol>
            <p role="status" aria-live="polite" className="sr-only">{traceComplete ? "Example complete: delivered." : "Example delivery pending."}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
