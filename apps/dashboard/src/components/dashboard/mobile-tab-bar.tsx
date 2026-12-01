"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Download,
  GitBranch,
  KeyRound,
  LayoutDashboard,
  Plus,
} from "lucide-react";
import { cn } from "@kestrelmq/ui/lib/utils";
import { useAuth } from "@/lib/auth-context";

export interface MobileTabBarProps {
  onOpenSendTestEvent: () => void;
}

export function MobileTabBar({ onOpenSendTestEvent }: MobileTabBarProps) {
  const pathname = usePathname();
  const { workspaces } = useAuth();
  const noWorkspace = workspaces.length === 0;
  const [hash, setHash] = React.useState<string>("");

  React.useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  const isDeliveries =
    pathname === "/dashboard" || pathname?.startsWith("/dashboard/deliveries");
  const isRules = pathname?.startsWith("/dashboard/rules");
  const isKeys =
    pathname?.startsWith("/dashboard/keys") ||
    (pathname?.startsWith("/dashboard/inbound") && hash === "#api-keys");
  const isInbound =
    pathname?.startsWith("/dashboard/inbound") && hash !== "#api-keys";

  return (
    <nav
      aria-label="Mobile Control Plane tabs"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#242429] bg-[#101012]/95 px-2 pt-2 pb-[calc(0.65rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center gap-1">
        {/* 1. Deliveries */}
        <Link
          href="/dashboard/deliveries"
          onClick={() => setHash("")}
          aria-current={isDeliveries ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-1 rounded-[8px] py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LayoutDashboard
            className={cn(
              "size-[17px]",
              isDeliveries ? "text-accent-primary" : "text-text-muted"
            )}
          />
          <span
            className={cn(
              "font-sans text-[10.5px] leading-none",
              isDeliveries
                ? "font-semibold text-text-primary"
                : "font-normal text-text-muted"
            )}
          >
            Deliveries
          </span>
        </Link>

        {/* 2. Rules */}
        <Link
          href="/dashboard/rules"
          onClick={() => setHash("")}
          aria-current={isRules ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-1 rounded-[8px] py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <GitBranch
            className={cn(
              "size-[17px]",
              isRules ? "text-accent-primary" : "text-text-muted"
            )}
          />
          <span
            className={cn(
              "font-sans text-[10.5px] leading-none",
              isRules
                ? "font-semibold text-text-primary"
                : "font-normal text-text-muted"
            )}
          >
            Rules
          </span>
        </Link>

        {/* Center + Button for SendTestEventDialog */}
        <div className="flex items-center justify-center">
          <span
            title={noWorkspace ? "Create a workspace first" : undefined}
            className="inline-flex"
          >
            <button
              type="button"
              onClick={onOpenSendTestEvent}
              disabled={noWorkspace}
              aria-label="Send Test Event"
              className="inline-flex size-10 items-center justify-center rounded-[11px] bg-accent-primary text-[#09090B] shadow-lg transition-transform hover:bg-accent-primary-hover active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent-primary disabled:active:scale-100"
            >
              <Plus className="size-5 stroke-[2.5]" />
            </button>
          </span>
        </div>

        {/* 3. Inbound */}
        <Link
          href="/dashboard/inbound"
          onClick={() => setHash("")}
          aria-current={isInbound ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-1 rounded-[8px] py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Download
            className={cn(
              "size-[17px]",
              isInbound ? "text-accent-primary" : "text-text-muted"
            )}
          />
          <span
            className={cn(
              "font-sans text-[10.5px] leading-none",
              isInbound
                ? "font-semibold text-text-primary"
                : "font-normal text-text-muted"
            )}
          >
            Inbound
          </span>
        </Link>

        {/* 4. Keys */}
        <Link
          href="/dashboard/inbound#api-keys"
          onClick={() => setHash("#api-keys")}
          aria-current={isKeys ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-1 rounded-[8px] py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <KeyRound
            className={cn(
              "size-[17px]",
              isKeys ? "text-accent-primary" : "text-text-muted"
            )}
          />
          <span
            className={cn(
              "font-sans text-[10.5px] leading-none",
              isKeys
                ? "font-semibold text-text-primary"
                : "font-normal text-text-muted"
            )}
          >
            Keys
          </span>
        </Link>
      </div>
    </nav>
  );
}
