"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Play,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import { WEB_URL } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  KESTREL_API_URL,
  normalizeProblemError,
} from "@kestrelmq/api-client";
import { isCloudMode, turnstileSiteKey } from "@/config/deployment";
import { useAuth } from "@/lib/auth-context";
import {
  AuthErrorAlert,
  formatAuthErrorMessage,
} from "../auth-error-alert";
import { CloudBetaCard } from "../cloud-beta-card";

const TurnstileField = dynamic(
  () => import("@/components/auth/turnstile-field"),
  { ssr: false }
);

// Turnstile is a Cloud-only registration challenge; never rendered (or loaded) when self-hosted.
const SHOW_TURNSTILE = isCloudMode && Boolean(turnstileSiteKey);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function BrandEmblem() {
  return (
    <a
      href={WEB_URL}
      aria-label="KestrelMQ Home"
      className="inline-flex w-fit items-center gap-2.5 rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="inline-flex size-[34px] items-center justify-center rounded-[10px] border border-[#242429] bg-[#18181B] lg:size-[40px] lg:rounded-[12px]">
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className="size-[17px] text-accent-primary lg:size-[20px]"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2l10 10-10 10-10-10z m0 5l5 5-5 5-5-5z"
          />
        </svg>
      </span>
      <span className="font-mono text-[11px] tracking-[0.06em] text-text-muted uppercase">
        KestrelMQ
      </span>
    </a>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { register, enableDemoMode, isLoading, isAuthenticated, isDemoMode } =
    useAuth();
  const hasLiveSession = !isLoading && isAuthenticated && !isDemoMode;

  React.useEffect(() => {
    if (hasLiveSession) {
      router.replace("/dashboard/deliveries");
    }
  }, [hasLiveSession, router]);

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(
    null
  );
  const [turnstileResetKey, setTurnstileResetKey] = React.useState(0);

  const [fieldErrors, setFieldErrors] = React.useState<{
    fullName?: string;
    email?: string;
    password?: string;
  }>({});
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  function validate(): boolean {
    const nextErrors: {
      fullName?: string;
      email?: string;
      password?: string;
    } = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (isCloudMode) {
      // Cloud accounts are identified by email only.
    } else if (!trimmedName) {
      nextErrors.fullName = "Full name is required.";
    } else if (trimmedName.length < 2) {
      nextErrors.fullName = "Full name must be at least 2 characters.";
    }

    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid operator email address.";
    }

    if (!password) {
      nextErrors.password = "Password is required.";
    } else if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!validate()) {
      toast.error("Check highlighted fields", {
        description: isCloudMode
          ? "Provide a valid email and a password of 8+ characters."
          : "Provide your full name, a valid email, and a password of 8+ characters.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        turnstileToken: SHOW_TURNSTILE ? (turnstileToken ?? undefined) : undefined,
      });
      toast.success("Operator account created", {
        description: `Provisioned workspace on ${KESTREL_API_URL}`,
      });
      router.push("/dashboard/deliveries");
    } catch (err) {
      setTurnstileToken(null);
      setTurnstileResetKey((n) => n + 1);
      const normalized = normalizeProblemError(err, "/v1/auth/register");
      const message = formatAuthErrorMessage(normalized, "register");
      setErrorMessage(message);
      toast.error("Registration failed", {
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleContinueInDemo() {
    enableDemoMode("manual");
    toast.success("Demo Mode active", {
      description: "Exploring Acme Commerce with stateful mock data.",
    });
    router.push("/dashboard/deliveries");
  }

  // Hold the form back until the cookie session check settles (no flash).
  if (isLoading || hasLiveSession) {
    return (
      <div
        role="status"
        aria-label="Checking session"
        className="flex w-full max-w-[460px] items-center justify-center py-16"
      >
        <Loader2 className="size-5 animate-spin text-text-muted" />
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-[460px] flex-col overflow-hidden rounded-[16px] border border-[#242429] bg-[#101012] shadow-2xl">
      {/* Card Header */}
      <div className="flex flex-col gap-3.5 px-6 pt-[26px] pb-[18px] lg:pt-8 lg:pb-[22px]">
        <BrandEmblem />
        <div className="flex flex-col gap-1.5">
          <h2 className="font-sans text-[21px] leading-tight font-bold tracking-[-0.02em] text-text-primary lg:text-[24px]">
            Create operator account
          </h2>
          <p className="font-sans text-[12.5px] text-text-muted">
            {isCloudMode
              ? "Create your KestrelMQ Cloud account"
              : "Provision your self-hosted KestrelMQ control plane"}
          </p>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="px-6">
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-[3px] rounded-[9px] border border-[#242429] bg-[#18181B] p-1"
        >
          <Link
            href="/login"
            role="tab"
            aria-selected="false"
            className="flex items-center justify-center rounded-[7px] border border-transparent px-3.5 py-2 font-sans text-[12.5px] font-normal text-text-secondary transition-colors hover:text-text-primary"
          >
            Sign In
          </Link>
          <span
            role="tab"
            aria-selected="true"
            className="flex items-center justify-center rounded-[7px] border border-[#242429] bg-[#101012] px-3.5 py-2 font-sans text-[12.5px] font-semibold text-accent-primary"
          >
            Register
          </span>
        </div>
      </div>

      {/* Form Body */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-3.5 px-6 pt-[18px] pb-[22px]"
      >
        <CloudBetaCard />

        {errorMessage && <AuthErrorAlert message={errorMessage} />}

        {/* Full Name Field (self-hosted only) */}
        {!isCloudMode && (
          <div className="flex flex-col gap-2">
            <label
              htmlFor="register-full-name"
              className="font-sans text-[11.5px] font-medium text-text-secondary"
            >
              Full name
            </label>
            <div
              className={cn(
                "flex items-center gap-2.5 rounded-[8px] border bg-[#18181B] px-[13px] py-3 transition-colors focus-within:border-accent-primary",
                fieldErrors.fullName ? "border-state-error" : "border-[#242429]"
              )}
            >
              <User
                aria-hidden="true"
                className="size-3.5 shrink-0 text-text-muted"
              />
              <input
                id="register-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Ada Lovelace"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) {
                    setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.fullName)}
                className="w-full bg-transparent font-sans text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none"
              />
            </div>
            {fieldErrors.fullName && (
              <p className="font-sans text-[11.5px] text-state-error">
                {fieldErrors.fullName}
              </p>
            )}
          </div>
        )}

        {/* Email Field */}
        <div className="flex flex-col gap-2">
          <label
            htmlFor="register-email"
            className="font-sans text-[11.5px] font-medium text-text-secondary"
          >
            Email
          </label>
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-[8px] border bg-[#18181B] px-[13px] py-3 transition-colors focus-within:border-accent-primary",
              fieldErrors.email ? "border-state-error" : "border-[#242429]"
            )}
          >
            <Mail
              aria-hidden="true"
              className="size-3.5 shrink-0 text-text-muted"
            />
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ada@kestrelmq.dev"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              className="w-full bg-transparent font-sans text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none"
            />
          </div>
          {fieldErrors.email && (
            <p className="font-sans text-[11.5px] text-state-error">
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="register-password"
              className="font-sans text-[11.5px] font-medium text-text-secondary"
            >
              Password
            </label>
            <span className="font-mono text-[10px] text-text-muted">
              min 8 chars · Argon2id
            </span>
          </div>
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-[8px] border bg-[#18181B] px-[13px] py-3 transition-colors focus-within:border-accent-primary",
              fieldErrors.password ? "border-state-error" : "border-[#242429]"
            )}
          >
            <Lock
              aria-hidden="true"
              className="size-3.5 shrink-0 text-text-muted"
            />
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Str0ngPassw0rd!2026"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              className="w-full bg-transparent font-sans text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="inline-flex shrink-0 items-center justify-center text-text-muted transition-colors hover:text-text-primary focus:outline-none"
            >
              {showPassword ? (
                <EyeOff className="size-3.5" />
              ) : (
                <Eye className="size-3.5" />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="font-sans text-[11.5px] text-state-error">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {SHOW_TURNSTILE && (
          <TurnstileField
            siteKey={turnstileSiteKey}
            onToken={setTurnstileToken}
            resetKey={turnstileResetKey}
          />
        )}

        {/* Primary Submit */}
        <button
          type="submit"
          disabled={
            isSubmitting || (SHOW_TURNSTILE && !turnstileToken)
          }
          className="mt-1 inline-flex h-[44px] w-full items-center justify-center gap-2 rounded-[9px] bg-accent-primary px-[18px] font-sans text-[14px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Creating Account…</span>
            </>
          ) : (
            <span>Create Account</span>
          )}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 py-1">
          <span className="h-px flex-1 bg-[#242429]" />
          <span className="font-sans text-[11.5px] text-text-muted">or</span>
          <span className="h-px flex-1 bg-[#242429]" />
        </div>

        {/* Continue in Demo Mode */}
        <button
          type="button"
          onClick={handleContinueInDemo}
          className="inline-flex h-[44px] w-full items-center justify-center gap-2.5 rounded-[9px] border border-[#242429] bg-[#18181B] px-[18px] font-sans text-[13.5px] font-semibold text-text-primary transition-colors hover:border-accent-primary/45 hover:bg-bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Play className="size-3.5 fill-accent-primary text-accent-primary" />
          <span>Continue in Demo Mode</span>
        </button>
      </form>

      {/* Security Footer */}
      <div className="flex items-start gap-2.5 border-t border-[#242429] bg-[#18181B] px-6 pt-3.5 pb-[18px]">
        <ShieldCheck
          aria-hidden="true"
          className="mt-0.5 size-[15px] shrink-0 text-dot-ok"
        />
        <div className="flex flex-col gap-0.5">
          <span className="font-sans text-[11.5px] font-semibold text-text-primary">
            Argon2id + Rotating Refresh Tokens
          </span>
          <span className="font-sans text-[10.5px] leading-[1.45] text-text-muted">
            Refresh families rotate atomically in Redis with OAuth 2.0 reuse
            detection.
          </span>
        </div>
      </div>
    </div>
  );
}
