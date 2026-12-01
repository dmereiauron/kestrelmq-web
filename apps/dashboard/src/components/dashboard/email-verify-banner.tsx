"use client";

import * as React from "react";
import { Loader2, Mail, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@kestrelmq/ui/lib/utils";
import { resendVerificationEmail } from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";

const DISMISS_KEY = "kmq.email-verify-banner.dismissed.v1";

/** Cloud-mode reminder for users whose `emailVerifiedAt` is `null`. */
export function EmailVerifyBanner({ className }: { className?: string }) {
  const { user, isDemoMode } = useAuth();
  const [dismissed, setDismissed] = React.useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [sending, setSending] = React.useState(false);

  if (isDemoMode || !user || user.emailVerifiedAt !== null || dismissed) {
    return null;
  }

  async function handleResend() {
    setSending(true);
    try {
      await resendVerificationEmail();
      toast.success("Verification email sent", {
        description: "Check your inbox for the link.",
      });
    } catch {
      toast.error("Could not resend verification email", {
        description: "Try again in a moment.",
      });
    } finally {
      setSending(false);
    }
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage failures
    }
  }

  return (
    <div
      role="status"
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border border-[#242429] bg-[#101012] px-3.5 py-2.5",
        className
      )}
    >
      <Mail className="size-4 shrink-0 text-accent-primary" aria-hidden="true" />
      <p className="min-w-[200px] flex-1 font-sans text-[12.5px] text-text-secondary">
        Verify your email to unlock the full{" "}
        <span className="font-semibold text-text-primary">10,000/mo</span> Free quota.
      </p>
      <button
        type="button"
        disabled={sending}
        onClick={() => void handleResend()}
        className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 font-sans text-xs font-semibold text-text-primary transition-colors hover:border-accent-primary/50 disabled:opacity-60"
      >
        {sending && <Loader2 className="size-3.5 animate-spin" />}
        Resend verification email
      </button>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={handleDismiss}
        className="inline-flex size-7 items-center justify-center rounded-[6px] text-text-muted hover:text-text-primary"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
