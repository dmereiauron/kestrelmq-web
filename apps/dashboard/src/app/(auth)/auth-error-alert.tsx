import * as React from "react";
import { CircleAlert } from "lucide-react";
import { SELFHOST_SCRIPT } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";
import type { NormalizedProblemError } from "@kestrelmq/api-client";
import { SHOW_CLOUD_BETA } from "./cloud-beta-card";

export type AuthFormMode = "login" | "register";

const GENERIC_DETAIL_PHRASES = new Set([
  "bad request",
  "unauthorized",
  "forbidden",
  "not found",
  "conflict",
  "unprocessable entity",
  "too many requests",
  "internal server error",
  "bad gateway",
  "service unavailable",
  "gateway timeout",
  "request error",
  "request failed",
  "unexpected client error occurred.",
]);

function hasMeaningfulDetail(detail?: string): detail is string {
  if (!detail) return false;
  const trimmed = detail.trim();
  if (!trimmed) return false;
  if (/^HTTP\s+\d{3}\b/i.test(trimmed)) return false;
  if (GENERIC_DETAIL_PHRASES.has(trimmed.toLowerCase())) return false;
  return true;
}

export function formatAuthErrorMessage(
  error: NormalizedProblemError,
  mode: AuthFormMode
): string {
  // During the rollout an unreachable or gateway-erroring Cloud API is expected.
  if (
    SHOW_CLOUD_BETA &&
    (error.isNetworkError || [502, 503, 504].includes(error.problem.status))
  ) {
    return `Managed Cloud API is currently offline for infrastructure provisioning. You can run KestrelMQ Self-Hosted right now using ${SELFHOST_SCRIPT}.`;
  }

  if (error.isNetworkError) {
    if (error.problem.status === 504) {
      return "Request timed out. Please try again.";
    }
    return "Service temporarily unavailable. Please try again.";
  }

  if (hasMeaningfulDetail(error.problem.detail)) {
    return error.problem.detail.trim();
  }

  switch (error.problem.status) {
    case 400:
    case 422:
      return mode === "register"
        ? "Please check your registration details and try again."
        : "Please check your email and password and try again.";
    case 401:
      return mode === "login"
        ? "Invalid email or password."
        : "Authentication failed. Please try again.";
    case 403:
      return "Access denied. Contact your workspace administrator.";
    case 409:
      return mode === "register"
        ? "An account with this email already exists."
        : "Unable to sign in due to an account conflict.";
    case 429:
      return "Too many attempts. Please wait a moment and try again.";
    case 502:
    case 503:
      return "Service temporarily unavailable. Please try again.";
    case 504:
      return "Request timed out. Please try again.";
    default:
      return mode === "register"
        ? "Unable to create account right now. Please try again."
        : "Unable to sign in right now. Please try again.";
  }
}

export interface AuthErrorAlertProps extends React.ComponentProps<"div"> {
  message: string;
}

export function AuthErrorAlert({
  message,
  className,
  ...props
}: AuthErrorAlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-[8px] border border-state-error-border bg-state-error-bg px-3.5 py-2.5 font-sans text-[12.5px] leading-[1.5] text-state-error",
        className
      )}
      {...props}
    >
      <CircleAlert
        aria-hidden="true"
        className="mt-[2px] size-4 shrink-0 text-state-error"
      />
      <span>{message}</span>
    </div>
  );
}
