import * as React from "react";
import { Bot, RotateCcw, ShieldCheck } from "lucide-react";
import { KestrelLogo } from "@kestrelmq/ui/components/logo";
import { WEB_URL } from "@kestrelmq/ui/config/site";

const BRAND_BULLETS = [
  {
    icon: RotateCcw,
    label: "At-least-once delivery with jittered retries",
  },
  {
    icon: ShieldCheck,
    label: "AES-256-GCM sealed integration credentials",
  },
  {
    icon: Bot,
    label: "Native MCP tools for AI agents",
  },
] as const;

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#09090B] text-text-primary lg:flex-row">
      {/* Desktop Left Brand Panel (matches Auth — Desktop frame in .pen) */}
      <aside className="hidden flex-1 flex-col justify-between border-r border-[#242429] bg-[#101012] p-12 xl:p-16 lg:flex">
        <div className="flex flex-col gap-7">
          <KestrelLogo href={WEB_URL} />

          <div className="mt-4 flex flex-col gap-4">
            <h1 className="max-w-[520px] font-sans text-[36px] leading-[1.14] font-bold tracking-[-0.025em] text-text-primary xl:text-[38px]">
              Guaranteed delivery, on your own infrastructure.
            </h1>
            <p className="max-w-[480px] font-sans text-[15px] leading-[1.6] text-text-secondary">
              Sign in to the control plane to inspect deliveries, replay
              failures and manage inbound gateways.
            </p>
          </div>

          <ul className="mt-2 flex max-w-[520px] flex-col gap-3">
            {BRAND_BULLETS.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.label}
                  className="flex items-center gap-2.5 font-sans text-[13.5px] text-text-secondary"
                >
                  <Icon
                    aria-hidden="true"
                    className="size-[15px] shrink-0 text-text-muted"
                  />
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-8">
          <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-dot-ok"
            />
            v0.1.0
          </span>
          <span className="inline-flex items-center rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
            MIT License
          </span>
          <span className="inline-flex items-center rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
            Self-hosted
          </span>
          <a
            href={`${WEB_URL}/docs`}
            className="ml-auto font-mono text-[11px] text-text-muted transition-colors hover:text-accent-primary"
          >
            Docs &rarr;
          </a>
        </div>
      </aside>

      {/* Right Auth Panel (Desktop 620px / Mobile full-width centered) */}
      <main className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#09090B] px-5 py-8 sm:px-8 lg:w-[620px] lg:shrink-0 lg:p-12">
        <div className="mb-6 flex w-full max-w-[460px] items-center justify-between lg:hidden">
          <KestrelLogo href={WEB_URL} size="sm" />
          <a
            href={`${WEB_URL}/docs`}
            className="font-mono text-[11px] text-text-muted transition-colors hover:text-text-primary"
          >
            Docs
          </a>
        </div>
        {children}
      </main>
    </div>
  );
}
