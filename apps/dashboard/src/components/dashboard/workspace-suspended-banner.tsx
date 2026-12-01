"use client";

import * as React from "react";
import Link from "next/link";
import { OctagonAlert } from "lucide-react";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  getSuspendedWorkspacesSnapshot,
  subscribeSuspendedWorkspaces,
} from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";

const EMPTY: readonly string[] = [];

/**
 * Cloud mode: shown when Core answered an operational request with HTTP 402 `WORKSPACE_SUSPENDED`
 * (e.g. the Free plan's monthly delivery cap was reached).
 */
export function WorkspaceSuspendedBanner({ className }: { className?: string }) {
  const { activeWorkspace } = useAuth();
  const suspended = React.useSyncExternalStore(
    subscribeSuspendedWorkspaces,
    getSuspendedWorkspacesSnapshot,
    () => EMPTY
  );
  if (!activeWorkspace || !suspended.includes(activeWorkspace.id)) return null;

  return (
    <div
      role="alert"
      data-slot="workspace-suspended-banner"
      className={cn(
        "flex items-start gap-3 rounded-[8px] border border-state-error-border bg-state-error-bg p-4",
        className
      )}
    >
      <OctagonAlert className="mt-0.5 size-[18px] shrink-0 text-state-error" />
      <div className="flex min-w-0 flex-col gap-1">
        <span className="font-sans text-[14px] font-semibold text-state-error">
          Workspace suspended
        </span>
        <p className="font-sans text-[13px] leading-[1.55] text-text-secondary">
          This workspace reached its monthly delivery limit, so Core is rejecting
          requests (HTTP 402). Upgrade your plan or wait for the next UTC month
          reset.{" "}
          <Link
            href="/settings/billing"
            className="font-semibold text-accent-primary underline-offset-2 hover:underline"
          >
            Go to billing
          </Link>
        </p>
      </div>
    </div>
  );
}
