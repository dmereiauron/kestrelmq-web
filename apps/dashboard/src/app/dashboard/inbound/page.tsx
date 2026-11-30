"use client";

import * as React from "react";
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ChannelBadge } from "@kestrelmq/ui/components/kestrel/channel-badge";
import { EmptyStateCard } from "@kestrelmq/ui/components/kestrel/empty-state-card";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import { StatusBadge } from "@kestrelmq/ui/components/kestrel/status-badge";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@kestrelmq/ui/components/ui/dialog";
import { Switch } from "@kestrelmq/ui/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@kestrelmq/ui/components/ui/table";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  createInboundSource,
  createWorkspaceApiKey,
  deleteInboundSource,
  fetchInboundSources,
  fetchWorkspaceApiKeys,
  KESTREL_API_URL,
  normalizeProblemError,
  pauseInboundSource,
  resumeInboundSource,
  revokeWorkspaceApiKey,
  rotateWorkspaceWebhookSecret,
  slugifyWorkspaceName,
  type ApiKeyItem,
  type CreatedApiKeyResponse,
  type InboundProviderType,
  type InboundSourceItem,
  type NormalizedProblemError,
} from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";

const INBOUND_PROVIDERS: readonly {
  value: InboundProviderType;
  label: string;
  headerHint: string;
}[] = [
  {
    value: "STRIPE",
    label: "Stripe",
    headerHint: "Stripe-Signature (t=,v1= · 300s replay tolerance)",
  },
  {
    value: "SHOPIFY",
    label: "Shopify",
    headerHint: "X-Shopify-Hmac-Sha256 (Base64 HMAC-SHA256)",
  },
  {
    value: "GITHUB",
    label: "GitHub",
    headerHint: "X-Hub-Signature-256 (sha256=<64-hex>)",
  },
  {
    value: "CUSTOM_HMAC",
    label: "Custom HMAC",
    headerHint: "X-KestrelMQ-Timestamp + X-KestrelMQ-Signature",
  },
  {
    value: "NONE",
    label: "No Signature (NONE)",
    headerHint: "Accepts unsigned webhooks on private networks",
  },
];

function formatRelativeDate(iso?: string | null): string {
  if (!iso) return "Never";
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function InboundAndKeysPage() {
  const {
    accessToken,
    activeWorkspace,
    isDemoMode,
    patchActiveWorkspace,
  } = useAuth();

  const [sources, setSources] = React.useState<InboundSourceItem[]>([]);
  const [apiKeys, setApiKeys] = React.useState<ApiKeyItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [reloadTick, setReloadTick] = React.useState(0);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [copiedTokenKey, setCopiedTokenKey] = React.useState<string | null>(
    null
  );

  // Create Inbound Source Dialog state
  const [sourceDialogOpen, setSourceDialogOpen] = React.useState(false);
  const [srcName, setSrcName] = React.useState("");
  const [srcSlug, setSrcSlug] = React.useState("");
  const [srcSlugTouched, setSrcSlugTouched] = React.useState(false);
  const [srcProvider, setSrcProvider] =
    React.useState<InboundProviderType>("STRIPE");
  const [srcSecret, setSrcSecret] = React.useState("");
  const [srcTargetUrl, setSrcTargetUrl] = React.useState("");
  const [srcMaxRate, setSrcMaxRate] = React.useState("10");
  const [isCreatingSource, setIsCreatingSource] = React.useState(false);
  const [sourceError, setSourceError] =
    React.useState<NormalizedProblemError | null>(null);

  // Generate API Key Dialog state
  const [keyDialogOpen, setKeyDialogOpen] = React.useState(false);
  const [newKeyName, setNewKeyName] = React.useState(
    "Production Checkout Service"
  );
  const [isMintingKey, setIsMintingKey] = React.useState(false);
  const [mintedKey, setMintedKey] =
    React.useState<CreatedApiKeyResponse | null>(null);
  const [keyError, setKeyError] =
    React.useState<NormalizedProblemError | null>(null);

  // Webhook Signing Secret & Rotation Dialog state
  const [showSigningSecret, setShowSigningSecret] = React.useState(false);
  const [rotateDialogOpen, setRotateDialogOpen] = React.useState(false);
  const [confirmWorkspaceName, setConfirmWorkspaceName] = React.useState("");
  const [isRotatingSecret, setIsRotatingSecret] = React.useState(false);
  const [rotateError, setRotateError] =
    React.useState<NormalizedProblemError | null>(null);

  const triggerReload = React.useCallback(() => {
    setIsLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    let cancelled = false;

    async function loadSourcesAndKeys() {
      try {
        const [loadedSources, loadedKeys] = await Promise.all([
          fetchInboundSources(accessToken, activeWorkspace!.id, isDemoMode),
          fetchWorkspaceApiKeys(accessToken, activeWorkspace!.id, isDemoMode),
        ]);
        if (!cancelled) {
          setSources(loadedSources);
          setApiKeys(loadedKeys);
        }
      } catch (err) {
        if (!cancelled) {
          const normalized = normalizeProblemError(err, "/v1/inbound-sources");
          toast.error(normalized.problem.title, {
            description: normalized.problem.detail,
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadSourcesAndKeys();
    return () => {
      cancelled = true;
    };
  }, [accessToken, activeWorkspace, isDemoMode, reloadTick]);

  async function copyText(id: string, value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedTokenKey(id);
      toast.success(`${label} copied to clipboard`);
      window.setTimeout(() => setCopiedTokenKey(null), 1800);
    } catch {
      toast.error(`Failed to copy ${label}`);
    }
  }

  function openCreateSourceModal() {
    setSourceError(null);
    setSrcName("");
    setSrcSlug("");
    setSrcSlugTouched(false);
    setSrcProvider("STRIPE");
    setSrcSecret("");
    setSrcTargetUrl("");
    setSrcMaxRate("10");
    setSourceDialogOpen(true);
  }

  async function handleCreateSourceSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeWorkspace) return;
    setSourceError(null);

    if (!srcName.trim()) {
      toast.error("Source name is required");
      return;
    }
    if (!/^https?:\/\/.+/.test(srcTargetUrl.trim())) {
      toast.error("Valid http:// or https:// targetUrl is required");
      return;
    }
    if (srcProvider !== "NONE" && !srcSecret.trim()) {
      toast.error("Upstream signingSecret is required for HMAC verification");
      return;
    }

    const parsedRate = Math.min(
      10000,
      Math.max(1, Number.parseInt(srcMaxRate, 10) || 10)
    );

    setIsCreatingSource(true);
    try {
      const created = await createInboundSource(
        accessToken,
        activeWorkspace.id,
        {
          name: srcName.trim(),
          sourceSlug: srcSlug.trim() || undefined,
          providerType: srcProvider,
          signingSecret:
            srcProvider === "NONE" ? undefined : srcSecret.trim(),
          targetUrl: srcTargetUrl.trim(),
          maxRatePerSec: parsedRate,
        },
        isDemoMode
      );
      toast.success(`Inbound gateway "${created.name}" created`, {
        description: `Receiver live at POST /v1/inbound/${created.sourceSlug}`,
      });
      setSourceDialogOpen(false);
      triggerReload();
    } catch (err) {
      const normalized = normalizeProblemError(err, "/v1/inbound-sources");
      setSourceError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsCreatingSource(false);
    }
  }

  async function handleTogglePause(source: InboundSourceItem) {
    if (!activeWorkspace) return;
    setBusyId(source.id);
    try {
      if (source.isPaused) {
        const res = await resumeInboundSource(
          accessToken,
          activeWorkspace.id,
          source.id,
          isDemoMode
        );
        setSources((prev) =>
          prev.map((s) => (s.id === source.id ? res.source : s))
        );
        toast.success(`Resumed "${source.name}"`, {
          description: `Draining ${res.resumedDeliveriesCount} buffered deliveries at ${source.maxRatePerSec} req/s.`,
        });
      } else {
        const updated = await pauseInboundSource(
          accessToken,
          activeWorkspace.id,
          source.id,
          isDemoMode
        );
        setSources((prev) =>
          prev.map((s) => (s.id === source.id ? updated : s))
        );
        toast.info(`Paused "${source.name}"`, {
          description:
            "Incoming webhooks will verify HMAC and buffer in PAUSED state.",
        });
      }
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/inbound-sources/${source.id}`
      );
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteSource(source: InboundSourceItem) {
    if (!activeWorkspace) return;
    setBusyId(source.id);
    try {
      await deleteInboundSource(
        accessToken,
        activeWorkspace.id,
        source.id,
        isDemoMode
      );
      setSources((prev) => prev.filter((s) => s.id !== source.id));
      toast.success(`Deleted inbound source "${source.name}"`);
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/inbound-sources/${source.id}`
      );
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setBusyId(null);
    }
  }

  function openGenerateKeyModal() {
    setKeyError(null);
    setMintedKey(null);
    setNewKeyName("Production Checkout Service");
    setKeyDialogOpen(true);
  }

  async function handleGenerateKeySubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeWorkspace) return;
    setKeyError(null);

    if (!newKeyName.trim()) {
      toast.error("Key name is required");
      return;
    }

    setIsMintingKey(true);
    try {
      const created = await createWorkspaceApiKey(
        accessToken,
        activeWorkspace.id,
        newKeyName.trim(),
        isDemoMode
      );
      setMintedKey(created);
      toast.success("API key minted", {
        description: "Copy your kmq_live_ key now — it will not be shown again.",
      });
      triggerReload();
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/workspaces/${activeWorkspace.id}/api-keys`
      );
      setKeyError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsMintingKey(false);
    }
  }

  async function handleRevokeKey(item: ApiKeyItem) {
    if (!activeWorkspace) return;
    setBusyId(item.id);
    try {
      await revokeWorkspaceApiKey(
        accessToken,
        activeWorkspace.id,
        item.id,
        isDemoMode
      );
      setApiKeys((prev) => prev.filter((k) => k.id !== item.id));
      toast.success(`Revoked API key "${item.name}"`);
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/workspaces/${activeWorkspace.id}/api-keys/${item.id}`
      );
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setBusyId(null);
    }
  }

  function openRotateSecretModal() {
    setRotateError(null);
    setConfirmWorkspaceName("");
    setRotateDialogOpen(true);
  }

  async function handleRotateSecretSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeWorkspace) return;
    if (confirmWorkspaceName.trim() !== activeWorkspace.name) {
      toast.error("Confirmation mismatch", {
        description: `Type "${activeWorkspace.name}" to confirm secret rotation.`,
      });
      return;
    }

    setIsRotatingSecret(true);
    setRotateError(null);
    try {
      const rotated = await rotateWorkspaceWebhookSecret(
        accessToken,
        activeWorkspace.id,
        isDemoMode
      );
      patchActiveWorkspace({
        id: activeWorkspace.id,
        webhookSigningSecret: rotated.webhookSigningSecret,
        updatedAt: rotated.updatedAt,
      });
      setShowSigningSecret(true);
      setRotateDialogOpen(false);
      toast.success("Webhook signing secret rotated", {
        description:
          "Update downstream webhook consumers with the new whsec_ secret.",
      });
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/workspaces/${activeWorkspace.id}/rotate-secret`
      );
      setRotateError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsRotatingSecret(false);
    }
  }

  const currentSecret =
    activeWorkspace?.webhookSigningSecret ??
    "whsec_9a8f1c4d2e70b36581c9f0e4a2d7b61359c8e4012f7d6a3b8c51e9042d7f6a1b";

  const maskedSecret = `${currentSecret.slice(0, 10)}••••••••••••••••••••${currentSecret.slice(-4)}`;

  return (
    <div className="flex flex-col gap-7">
      {/* =================================================================== */}
      {/* SECTION 1: INBOUND GATEWAYS                                         */}
      {/* =================================================================== */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
              INBOUND GATEWAYS
            </span>
            <h2 className="font-sans text-[16px] font-semibold text-text-primary">
              Inbound Webhook Sources
            </h2>
            <p className="font-sans text-[12.5px] text-text-muted">
              Verify upstream HMAC signatures over raw bytes, pause into
              buffered state, and drain at `maxRatePerSec`.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateSourceModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-accent-primary px-3.5 font-sans text-[12.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover"
          >
            <Plus className="size-4 stroke-[2.5]" />
            <span>New Inbound Source</span>
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-[12px] border border-[#242429] bg-[#101012] py-14 font-mono text-xs text-text-muted">
            <Loader2 className="size-4 animate-spin text-accent-primary" />
            <span>Loading inbound gateways…</span>
          </div>
        ) : sources.length === 0 ? (
          <EmptyStateCard
            icon={Download}
            title="No inbound gateways configured"
            description="Create an inbound gateway for Stripe, Shopify, GitHub, or Custom HMAC to buffer and rate-shape incoming webhooks."
            actionLabel="New Inbound Source"
            actionIcon={Plus}
            onAction={openCreateSourceModal}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {sources.map((src) => {
              const receiverUrl = `${KESTREL_API_URL}/v1/inbound/${src.sourceSlug}`;
              const copyKey = `src-${src.id}`;
              const isBusy = busyId === src.id;

              return (
                <div
                  key={src.id}
                  className="flex flex-col justify-between gap-3.5 rounded-[12px] border border-[#242429] bg-[#101012] p-4"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="truncate font-sans text-[14px] font-semibold text-text-primary">
                          {src.name}
                        </span>
                        <ChannelBadge channel={src.providerType} size="sm" />
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeleteSource(src)}
                        aria-label={`Delete ${src.name}`}
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-[6px] text-text-muted transition-colors hover:bg-[#18181B] hover:text-dot-err disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>

                    {/* Public Receiver Endpoint with Copy */}
                    <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[#242429] bg-[#18181B] px-2.5 py-2">
                      <div className="min-w-0 flex-1">
                        <span className="block font-mono text-[9.5px] text-text-muted">
                          POST RECEIVER URL
                        </span>
                        <span className="block truncate font-mono text-[11px] text-text-primary">
                          {receiverUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(copyKey, receiverUrl, "Inbound URL")
                        }
                        aria-label="Copy receiver URL"
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-[6px] border border-[#242429] bg-[#101012] text-text-muted transition-colors hover:text-text-primary"
                      >
                        {copiedTokenKey === copyKey ? (
                          <Check className="size-3.5 text-dot-ok" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </button>
                    </div>

                    {/* Status + Rate Shaping */}
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        status={src.isPaused ? "PAUSED" : "ACTIVE"}
                        bufferingCount={
                          src.isPaused ? src.bufferedCount : undefined
                        }
                        size="sm"
                      />
                      <span className="rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
                        {src.maxRatePerSec} req/s
                      </span>
                    </div>

                    <p className="truncate font-mono text-[10.5px] text-text-muted">
                      &rarr; {src.targetUrl}
                    </p>
                  </div>

                  {/* Card Footer: Pause / Resume */}
                  <div className="flex items-center justify-between gap-2 border-t border-[#242429] pt-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        size="sm"
                        aria-label={`Toggle forwarding for ${src.name}`}
                        checked={!src.isPaused}
                        disabled={isBusy}
                        onCheckedChange={() => void handleTogglePause(src)}
                      />
                      <span className="font-mono text-[10.5px] text-text-muted">
                        {src.isPaused ? "Buffering" : "Forwarding"}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleTogglePause(src)}
                      className={cn(
                        "inline-flex h-7 items-center gap-1.5 rounded-[6px] border px-2.5 font-sans text-xs font-medium transition-colors disabled:opacity-50",
                        src.isPaused
                          ? "border-accent-primary/40 bg-state-warn-bg text-accent-primary hover:border-accent-primary"
                          : "border-[#242429] bg-[#18181B] text-text-secondary hover:text-text-primary"
                      )}
                    >
                      {src.isPaused ? (
                        <>
                          <Play className="size-3 fill-current" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause className="size-3" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* SECTION 2: API KEYS & WEBHOOK SIGNING SECRET                        */}
      {/* =================================================================== */}
      <section id="api-keys" className="scroll-mt-20 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
              API KEYS & SIGNING SECRET
            </span>
            <h2 className="font-sans text-[16px] font-semibold text-text-primary">
              Workspace Credentials
            </h2>
            <p className="font-sans text-[12.5px] text-text-muted">
              Manage `kmq_live_` ingestion keys (`SHA-256` hashed) and outbound
              HMAC `webhook_signing_secret`.
            </p>
          </div>

          <button
            type="button"
            onClick={openGenerateKeyModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#242429] bg-[#18181B] px-3.5 font-sans text-[12.5px] font-semibold text-text-primary transition-colors hover:border-accent-primary/50"
          >
            <KeyRound className="size-3.5 text-accent-primary" />
            <span>+ Generate API Key</span>
          </button>
        </div>

        {/* Outbound Webhook Signing Secret Card */}
        <div className="flex flex-col gap-3 rounded-[12px] border border-[#242429] bg-[#101012] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <Lock className="size-3.5 text-accent-primary" />
              <span className="font-sans text-[13.5px] font-semibold text-text-primary">
                Outbound `webhook_signing_secret`
              </span>
              <span className="rounded border border-[#242429] bg-[#18181B] px-1.5 py-0.5 font-mono text-[9.5px] text-text-muted">
                HMAC-SHA256
              </span>
            </div>
            <p className="font-sans text-xs text-text-muted">
              Signs every outbound webhook in{" "}
              <code className="font-mono text-[11px] text-text-secondary">
                X-KestrelMQ-Signature: v1=...
              </code>
              .
            </p>
            <div className="mt-1 flex items-center gap-2 rounded-[8px] border border-[#242429] bg-[#18181B] px-3 py-2 sm:max-w-xl">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-text-primary">
                {showSigningSecret ? currentSecret : maskedSecret}
              </span>
              <button
                type="button"
                onClick={() => setShowSigningSecret((prev) => !prev)}
                aria-label={
                  showSigningSecret
                    ? "Hide signing secret"
                    : "Reveal signing secret"
                }
                className="inline-flex size-6 items-center justify-center rounded text-text-muted hover:text-text-primary"
              >
                {showSigningSecret ? (
                  <EyeOff className="size-3.5" />
                ) : (
                  <Eye className="size-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "whsec",
                    currentSecret,
                    "Webhook signing secret"
                  )
                }
                aria-label="Copy webhook signing secret"
                className="inline-flex size-6 items-center justify-center rounded text-text-muted hover:text-text-primary"
              >
                {copiedTokenKey === "whsec" ? (
                  <Check className="size-3.5 text-dot-ok" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={openRotateSecretModal}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-state-error-border bg-state-error-bg px-3.5 font-sans text-xs font-semibold text-state-error transition-colors hover:bg-state-error/20"
          >
            <RotateCcw className="size-3.5" />
            <span>Rotate Secret</span>
          </button>
        </div>

        {/* API Keys Table / Mobile List */}
        <div className="overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]">
          {apiKeys.length === 0 ? (
            <div className="p-6">
              <EmptyStateCard
                icon={KeyRound}
                title="No workspace API keys"
                description="Mint a kmq_live_ API key to publish events via @kestrelmq/sdk or connect Claude Code / Cursor to /mcp."
                actionLabel="Generate API Key"
                actionIcon={KeyRound}
                onAction={openGenerateKeyModal}
              />
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader className="bg-[#18181B]">
                    <TableRow className="border-[#242429] hover:bg-transparent">
                      <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                        Name
                      </TableHead>
                      <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                        Key Hash / Prefix
                      </TableHead>
                      <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                        Last Used
                      </TableHead>
                      <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                        Status
                      </TableHead>
                      <TableHead className="px-4 text-right font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {apiKeys.map((key) => (
                      <TableRow
                        key={key.id}
                        className="border-[#242429] hover:bg-[#18181B]/45"
                      >
                        <TableCell className="px-4 py-3 font-sans text-[13px] font-medium text-text-primary">
                          {key.name}
                        </TableCell>
                        <TableCell className="px-4 py-3 font-mono text-xs text-text-secondary">
                          {key.keyPrefix ??
                            `kmq_live_${key.id.replace(/[^a-z0-9]/gi, "").slice(0, 6)}••••••••••`}
                        </TableCell>
                        <TableCell className="px-4 py-3 font-mono text-xs text-text-muted">
                          {key.lastUsedAt
                            ? formatRelativeDate(key.lastUsedAt)
                            : formatRelativeDate(key.createdAt)}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <StatusBadge
                            status={key.revokedAt ? "REVOKED" : "ACTIVE"}
                            size="sm"
                          />
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={busyId === key.id}
                            onClick={() => void handleRevokeKey(key)}
                            className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 font-sans text-xs font-medium text-dot-err transition-colors hover:border-state-error-border hover:bg-state-error-bg disabled:opacity-40"
                          >
                            Revoke
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile API Keys List */}
              <div className="divide-y divide-[#242429] md:hidden">
                {apiKeys.map((key) => (
                  <div key={key.id} className="flex flex-col gap-2 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-sans text-[13px] font-semibold text-text-primary">
                        {key.name}
                      </span>
                      <StatusBadge
                        status={key.revokedAt ? "REVOKED" : "ACTIVE"}
                        size="sm"
                      />
                    </div>
                    <span className="font-mono text-xs text-text-secondary">
                      {key.keyPrefix ?? "kmq_live_••••••••••••"}
                    </span>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-mono text-[10.5px] text-text-muted">
                        Created {formatRelativeDate(key.createdAt)}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === key.id}
                        onClick={() => void handleRevokeKey(key)}
                        className="rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 py-1 font-sans text-xs font-medium text-dot-err"
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* DIALOG 1: CREATE INBOUND SOURCE (POST /v1/inbound-sources)          */}
      {/* =================================================================== */}
      <Dialog open={sourceDialogOpen} onOpenChange={setSourceDialogOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-h-[92dvh] w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[520px]"
        >
          <div className="flex items-center justify-between border-b border-[#242429] px-[18px] py-4">
            <div className="flex items-center gap-2">
              <Download className="size-4 text-accent-primary" />
              <DialogTitle className="font-sans text-[14.5px] font-semibold text-text-primary">
                New Inbound Webhook Source
              </DialogTitle>
            </div>
            <DialogClose
              render={
                <button
                  type="button"
                  aria-label="Close"
                  className="inline-flex size-7 items-center justify-center rounded-[6px] text-text-muted hover:bg-[#18181B] hover:text-text-primary"
                />
              }
            >
              <X className="size-4" />
            </DialogClose>
          </div>
          <DialogDescription className="sr-only">
            Create an inbound webhook source with signature verification and
            downstream rate limiting.
          </DialogDescription>

          <form onSubmit={handleCreateSourceSubmit} className="flex flex-col">
            <div className="flex max-h-[72dvh] flex-col gap-4 overflow-y-auto p-[18px]">
              {sourceError && (
                <ProblemDetailsBanner
                  problem={sourceError.problem}
                  description={sourceError.problem.detail}
                  headers={sourceError.headers}
                  showProblemJson={!sourceError.isNetworkError}
                  className="p-3.5"
                />
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="src-name"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Source name
                  </label>
                  <input
                    id="src-name"
                    type="text"
                    required
                    placeholder="Stripe Billing Webhooks"
                    value={srcName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSrcName(val);
                      if (!srcSlugTouched) {
                        setSrcSlug(slugifyWorkspaceName(val));
                      }
                    }}
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-sans text-[13px] text-text-primary focus:border-accent-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="src-slug"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Receiver slug (`sourceSlug`)
                  </label>
                  <input
                    id="src-slug"
                    type="text"
                    placeholder="stripe-billing-prod"
                    value={srcSlug}
                    onChange={(e) => {
                      setSrcSlugTouched(true);
                      setSrcSlug(slugifyWorkspaceName(e.target.value));
                    }}
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="src-provider"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  Signature verification strategy (`providerType`)
                </label>
                <select
                  id="src-provider"
                  value={srcProvider}
                  onChange={(e) =>
                    setSrcProvider(e.target.value as InboundProviderType)
                  }
                  className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-sans text-[12.5px] text-text-primary focus:border-accent-primary focus:outline-none"
                >
                  {INBOUND_PROVIDERS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label} — {p.headerHint}
                    </option>
                  ))}
                </select>
              </div>

              {srcProvider !== "NONE" && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="src-secret"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Upstream signing secret (`AES-256-GCM` encrypted)
                  </label>
                  <input
                    id="src-secret"
                    type="password"
                    required
                    placeholder="whsec_upstream_provider_secret"
                    value={srcSecret}
                    onChange={(e) => setSrcSecret(e.target.value)}
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_130px]">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="src-target"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Downstream consumer URL (`targetUrl`)
                  </label>
                  <input
                    id="src-target"
                    type="url"
                    required
                    placeholder="https://api.acme.io/internal/webhooks/stripe"
                    value={srcTargetUrl}
                    onChange={(e) => setSrcTargetUrl(e.target.value)}
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="src-rate"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Max req/sec
                  </label>
                  <input
                    id="src-rate"
                    type="number"
                    min={1}
                    max={10000}
                    value={srcMaxRate}
                    onChange={(e) => setSrcMaxRate(e.target.value)}
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#242429] bg-[#18181B] px-[18px] py-3.5">
              <DialogClose
                render={
                  <button
                    type="button"
                    className="inline-flex h-9 items-center rounded-[8px] border border-[#242429] px-4 font-sans text-[12.5px] font-semibold text-text-primary hover:bg-[#101012]"
                  />
                }
              >
                Cancel
              </DialogClose>
              <button
                type="submit"
                disabled={isCreatingSource}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover disabled:opacity-50"
              >
                {isCreatingSource && (
                  <Loader2 className="size-3.5 animate-spin" />
                )}
                <span>Create Source</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* =================================================================== */}
      {/* DIALOG 2: GENERATE API KEY (One-time kmq_live_ reveal)              */}
      {/* =================================================================== */}
      <Dialog open={keyDialogOpen} onOpenChange={setKeyDialogOpen}>
        <DialogContent
          showCloseButton={false}
          className="w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[480px]"
        >
          <div className="flex items-center justify-between border-b border-[#242429] px-[18px] py-4">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-accent-primary" />
              <DialogTitle className="font-sans text-[14.5px] font-semibold text-text-primary">
                Generate API Key
              </DialogTitle>
            </div>
            <DialogClose
              render={
                <button
                  type="button"
                  aria-label="Close"
                  className="inline-flex size-7 items-center justify-center rounded-[6px] text-text-muted hover:bg-[#18181B] hover:text-text-primary"
                />
              }
            >
              <X className="size-4" />
            </DialogClose>
          </div>
          <DialogDescription className="sr-only">
            Mint a workspace kmq_live_ API key shown once at creation.
          </DialogDescription>

          {mintedKey ? (
            <div className="flex flex-col">
              <div className="flex flex-col gap-4 p-[18px]">
                <div className="flex items-start gap-2.5 rounded-[10px] border border-accent-primary/40 bg-state-warn-bg p-3.5">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-accent-primary" />
                  <p className="font-sans text-xs leading-[1.55] text-text-primary">
                    <strong>Save this plaintext key now.</strong> KestrelMQ
                    stores only its lowercase `SHA-256` hash (`key_hash`) and
                    can never display it again.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
                    {mintedKey.name} · Plaintext API Key
                  </span>
                  <div className="flex items-center justify-between gap-2 rounded-[8px] border border-accent-primary/50 bg-[#18181B] p-3">
                    <code className="min-w-0 flex-1 break-all font-mono text-xs text-accent-primary">
                      {mintedKey.apiKey}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText("minted", mintedKey.apiKey, "API Key")
                      }
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] bg-accent-primary px-3 font-sans text-xs font-semibold text-[#09090B] hover:bg-accent-primary-hover"
                    >
                      {copiedTokenKey === "minted" ? (
                        <>
                          <Check className="size-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="size-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end border-t border-[#242429] bg-[#18181B] px-[18px] py-3.5">
                <button
                  type="button"
                  onClick={() => setKeyDialogOpen(false)}
                  className="inline-flex h-9 items-center rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover"
                >
                  I&apos;ve Saved This Key
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleGenerateKeySubmit} className="flex flex-col">
              <div className="flex flex-col gap-4 p-[18px]">
                <p className="font-sans text-[13px] leading-[1.55] text-text-secondary">
                  The plaintext key is shown once at creation. Only its SHA-256
                  hash is stored — copy it immediately into your secret manager.
                </p>

                {keyError && (
                  <ProblemDetailsBanner
                    problem={keyError.problem}
                    description={keyError.problem.detail}
                    headers={keyError.headers}
                    showProblemJson={!keyError.isNetworkError}
                    className="p-3.5"
                  />
                )}

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="api-key-name"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Key name
                  </label>
                  <input
                    id="api-key-name"
                    type="text"
                    required
                    placeholder="Production Checkout Service"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-sans text-[13px] text-text-primary focus:border-accent-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-sans text-[11.5px] font-medium text-text-secondary">
                    Scope
                  </span>
                  <div className="rounded-[8px] border border-[#242429] bg-[#18181B] px-3 py-2.5 font-mono text-xs text-text-primary">
                    Ingest (/v1/events) + Deliveries + MCP (/mcp)
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-[10px] border border-accent-primary/30 bg-[#18181B] p-3">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-accent-primary" />
                  <span className="font-sans text-xs text-text-secondary">
                    Shown once. KestrelMQ cannot recover a lost key — revoke and
                    generate a new one instead.
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#242429] bg-[#18181B] px-[18px] py-3.5">
                <DialogClose
                  render={
                    <button
                      type="button"
                      className="inline-flex h-9 items-center rounded-[8px] border border-[#242429] px-4 font-sans text-[12.5px] font-semibold text-text-primary hover:bg-[#101012]"
                    />
                  }
                >
                  Cancel
                </DialogClose>
                <button
                  type="submit"
                  disabled={isMintingKey}
                  className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover disabled:opacity-50"
                >
                  {isMintingKey && (
                    <Loader2 className="size-3.5 animate-spin" />
                  )}
                  <span>Create Key</span>
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* =================================================================== */}
      {/* DIALOG 3: ROTATE WEBHOOK SIGNING SECRET (Workspace Name Confirm)    */}
      {/* =================================================================== */}
      <Dialog open={rotateDialogOpen} onOpenChange={setRotateDialogOpen}>
        <DialogContent
          showCloseButton={false}
          className="w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[460px]"
        >
          <div className="flex items-center justify-between border-b border-[#242429] px-[18px] py-4">
            <div className="flex items-center gap-2">
              <RotateCcw className="size-4 text-state-error" />
              <DialogTitle className="font-sans text-[14.5px] font-semibold text-text-primary">
                Rotate Webhook Signing Secret
              </DialogTitle>
            </div>
            <DialogClose
              render={
                <button
                  type="button"
                  aria-label="Close"
                  className="inline-flex size-7 items-center justify-center rounded-[6px] text-text-muted hover:bg-[#18181B] hover:text-text-primary"
                />
              }
            >
              <X className="size-4" />
            </DialogClose>
          </div>
          <DialogDescription className="sr-only">
            Confirm workspace name to atomically rotate webhook_signing_secret.
          </DialogDescription>

          <form onSubmit={handleRotateSecretSubmit} className="flex flex-col">
            <div className="flex flex-col gap-4 p-[18px]">
              <div className="rounded-[9px] border border-state-error-border bg-state-error-bg p-3.5 font-sans text-xs leading-[1.55] text-text-secondary">
                Rotating{" "}
                <code className="font-mono text-text-primary">
                  webhook_signing_secret
                </code>{" "}
                immediately signs subsequent outbound attempts with the new{" "}
                <code className="font-mono text-text-primary">whsec_</code>{" "}
                secret. Existing webhook receivers must be updated or signature
                verification will fail.
              </div>

              {rotateError && (
                <ProblemDetailsBanner
                  problem={rotateError.problem}
                  description={rotateError.problem.detail}
                  headers={rotateError.headers}
                  showProblemJson={!rotateError.isNetworkError}
                  className="p-3.5"
                />
              )}

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="confirm-ws-rotate"
                  className="font-sans text-xs text-text-secondary"
                >
                  Type{" "}
                  <strong className="font-mono text-text-primary">
                    {activeWorkspace?.name}
                  </strong>{" "}
                  to confirm rotation:
                </label>
                <input
                  id="confirm-ws-rotate"
                  type="text"
                  required
                  placeholder={activeWorkspace?.name ?? "Workspace name"}
                  value={confirmWorkspaceName}
                  onChange={(e) => setConfirmWorkspaceName(e.target.value)}
                  className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-state-error focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#242429] bg-[#18181B] px-[18px] py-3.5">
              <DialogClose
                render={
                  <button
                    type="button"
                    className="inline-flex h-9 items-center rounded-[8px] border border-[#242429] px-4 font-sans text-[12.5px] font-semibold text-text-primary hover:bg-[#101012]"
                  />
                }
              >
                Cancel
              </DialogClose>
              <button
                type="submit"
                disabled={
                  isRotatingSecret ||
                  confirmWorkspaceName.trim() !== activeWorkspace?.name
                }
                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-state-error px-4 font-sans text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-40"
              >
                {isRotatingSecret && (
                  <Loader2 className="size-3.5 animate-spin" />
                )}
                <span>Rotate Secret</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
