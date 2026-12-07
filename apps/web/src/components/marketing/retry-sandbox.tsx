"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@kestrelmq/ui/hooks/use-reduced-motion";
const modes = ["200", "500", "429", "timeout"] as const;
type Mode = typeof modes[number];

const labels: Record<Mode, string> = {
  "200": "200 OK",
  "500": "500 Error",
  "429": "429 Rate Limit",
  timeout: "Timeout",
};

const waits = ["10s", "1m", "5m", "30m"];

export function RetrySandbox() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("500");
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (timer.current)
      clearInterval(timer.current);
  }, []);

  function stop() {
    if (timer.current)
      clearInterval(timer.current);

    timer.current = null;
    setRunning(false);
  }

  function run() {
    stop();
    const total = mode === "200" ? 1 : 5;

    if (reduce) {
      setStep(total);
      return;
    }

    setStep(1);
    setRunning(total > 1);

    if (total === 1)
      return;

    let current = 1;

    timer.current = setInterval(() => {
      current += 1;
      setStep(current);

      if (current >= total)
        stop();
    }, 450);
  }

  const finished = step === (mode === "200" ? 1 : 5);

  return (
    <section aria-labelledby="retry-title" className="border-b border-border py-14 md:py-20">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:px-12">
        <div>
          <p className="mb-3 font-mono text-xs uppercase tracking-wider text-accent-primary">Try a failure</p>
          <h2 id="retry-title" className="text-3xl font-semibold tracking-tight">Know what happens when a receiver fails.</h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-text-secondary">A deterministic local simulation of five total attempts. The four default waits are 10s, 1m, 5m and 30m, with ±10% jitter in production. Time below is compressed; this demo sends no requests.</p>
        </div>
        <div className="rounded-xl border border-border bg-bg-card p-5">
          <label htmlFor="retry-mode" className="mr-3 text-sm text-text-secondary">Receiver response</label>
          <select
            id="retry-mode"
            value={mode}
            onChange={event => {
              stop();
              setMode(event.target.value as Mode);
              setStep(0);
            }}
            className="rounded-md border border-border bg-bg-base px-3 py-2 text-sm text-text-primary">{modes.map(value => <option key={value} value={value}>{labels[value]}</option>)}</select>
          <ol className="my-5 grid grid-cols-5 gap-2" aria-label="Simulated delivery attempts">
            {[1, 2, 3, 4, 5].map(attempt => <li
              key={attempt}
              className={`rounded-lg border p-2 text-center font-mono text-xs ${attempt <= step ? "border-accent-primary/50 bg-state-warn-bg text-accent-primary" : "border-border text-text-muted"}`}><span className="block">#{attempt}</span><span className="mt-2 block text-[10px]">{mode === "200" && attempt > 1 ? "unused" : attempt === 1 ? "initial" : `+${waits[attempt - 2]}`}</span></li>)}
          </ol>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={run}
              disabled={running}
              className="rounded-lg border border-accent-primary/40 px-4 py-2 text-sm text-accent-primary outline-none focus-visible:ring-2 focus-visible:ring-accent-primary disabled:opacity-50">{running ? "Simulating…" : "Run simulation"}</button>
            <span className="text-xs text-text-muted">Simulated timing · real timeout attempts can take 10s each</span>
          </div>
          <p role="status" aria-live="polite" className="mt-4 min-h-5 text-sm text-text-secondary">{finished ? mode === "200" ? "DELIVERED on the first attempt." : "FAILED after five attempts → inspect in DLQ and replay." : running ? "RETRYING · compressed backoff" : "Choose a response and run the example."}</p>
        </div>
      </div>
    </section>
  );
}
