"use client";

import * as React from "react";
import {
  CheckCircle2,
  FileCode2,
  GitBranch,
  Loader2,
  Lock,
  Mail,
  Plug,
  PlugZap,
  Plus,
  Send,
  Trash2,
  Webhook,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@kestrelmq/ui/components/ui/tabs";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  createWorkspaceIntegration,
  createWorkspaceRule,
  createWorkspaceTemplate,
  deleteWorkspaceIntegration,
  deleteWorkspaceRule,
  fetchWorkspaceIntegrations,
  fetchWorkspaceRules,
  fetchWorkspaceTemplates,
  normalizeProblemError,
  testWorkspaceIntegration,
  updateWorkspaceRule,
  type CreateIntegrationInput,
  type IntegrationItem,
  type NormalizedProblemError,
  type RoutingRuleItem,
  type TemplateItem,
  type TestIntegrationResponse,
} from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";

type ProviderChoice = "CUSTOM_WEBHOOK" | "MAILGUN" | "TELEGRAM_BOT";

const WILDCARD_PRESETS = [
  "order.*",
  "order.paid",
  "user.invited",
  "invoice.*",
  "*",
] as const;

export default function RoutingRulesAndIntegrationsPage() {
  const { accessToken, activeWorkspace, isDemoMode, user } = useAuth();

  const [activeTab, setActiveTab] = React.useState<string>("rules");
  const [rules, setRules] = React.useState<RoutingRuleItem[]>([]);
  const [integrations, setIntegrations] = React.useState<IntegrationItem[]>([]);
  const [templates, setTemplates] = React.useState<TemplateItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [reloadTick, setReloadTick] = React.useState(0);

  // Create Rule Dialog state
  const [ruleDialogOpen, setRuleDialogOpen] = React.useState(false);
  const [ruleEventName, setRuleEventName] = React.useState("order.*");
  const [ruleIntegrationId, setRuleIntegrationId] = React.useState("");
  const [ruleTargetOverride, setRuleTargetOverride] = React.useState("");
  const [ruleTemplateId, setRuleTemplateId] = React.useState<string>("__byot__");
  const [ruleIsActive, setRuleIsActive] = React.useState(true);
  const [showNewTemplateForm, setShowNewTemplateForm] = React.useState(false);
  const [newTplName, setNewTplName] = React.useState("");
  const [newTplSubject, setNewTplSubject] = React.useState("");
  const [newTplBody, setNewTplBody] = React.useState(
    "Order {{orderId}} settled for ${{amount}} {{currency}}"
  );
  const [isSavingRule, setIsSavingRule] = React.useState(false);
  const [ruleFormError, setRuleFormError] =
    React.useState<NormalizedProblemError | null>(null);

  // Add Integration Dialog state
  const [intDialogOpen, setIntDialogOpen] = React.useState(false);
  const [intProvider, setIntProvider] =
    React.useState<ProviderChoice>("CUSTOM_WEBHOOK");
  const [intName, setIntName] = React.useState("");
  // CUSTOM_WEBHOOK fields
  const [whUrl, setWhUrl] = React.useState("");
  const [whSigningSecret, setWhSigningSecret] = React.useState("");
  const [whHeaders, setWhHeaders] = React.useState<
    { key: string; value: string }[]
  >([{ key: "X-Environment", value: "production" }]);
  // MAILGUN fields
  const [mgApiKey, setMgApiKey] = React.useState("");
  const [mgDomain, setMgDomain] = React.useState("");
  const [mgFrom, setMgFrom] = React.useState("");
  const [mgRegion, setMgRegion] = React.useState<"US" | "EU">("EU");
  const [mgBaseUrl, setMgBaseUrl] = React.useState("");
  // TELEGRAM_BOT fields
  const [tgBotToken, setTgBotToken] = React.useState("");
  const [tgDefaultChatId, setTgDefaultChatId] = React.useState("");
  const [tgBaseUrl, setTgBaseUrl] = React.useState("");
  const [isSavingInt, setIsSavingInt] = React.useState(false);
  const [intFormError, setIntFormError] =
    React.useState<NormalizedProblemError | null>(null);

  // Test Connection Dialog state
  const [testDialogInt, setTestDialogInt] =
    React.useState<IntegrationItem | null>(null);
  const [testTarget, setTestTarget] = React.useState("");
  const [isTestingInt, setIsTestingInt] = React.useState(false);
  const [testResult, setTestResult] =
    React.useState<TestIntegrationResponse | null>(null);
  const [testError, setTestError] =
    React.useState<NormalizedProblemError | null>(null);

  const [busyItemId, setBusyItemId] = React.useState<string | null>(null);

  const triggerReload = React.useCallback(() => {
    setIsLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    let cancelled = false;

    async function loadAll() {
      try {
        const [loadedRules, loadedIntegrations, loadedTemplates] =
          await Promise.all([
            fetchWorkspaceRules(accessToken, activeWorkspace!.id, isDemoMode),
            fetchWorkspaceIntegrations(
              accessToken,
              activeWorkspace!.id,
              isDemoMode
            ),
            fetchWorkspaceTemplates(
              accessToken,
              activeWorkspace!.id,
              isDemoMode
            ),
          ]);
        if (!cancelled) {
          setRules(loadedRules);
          setIntegrations(loadedIntegrations);
          setTemplates(loadedTemplates);
        }
      } catch (err) {
        if (!cancelled) {
          const normalized = normalizeProblemError(err, "/v1/rules");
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

    void loadAll();
    return () => {
      cancelled = true;
    };
  }, [accessToken, activeWorkspace, isDemoMode, reloadTick]);

  function openCreateRuleDialog() {
    setRuleFormError(null);
    setRuleEventName("order.*");
    setRuleIntegrationId(integrations[0]?.id ?? "");
    setRuleTargetOverride("");
    setRuleTemplateId("__byot__");
    setRuleIsActive(true);
    setShowNewTemplateForm(false);
    setRuleDialogOpen(true);
  }

  function openAddIntegrationDialog(preset: ProviderChoice = "CUSTOM_WEBHOOK") {
    setIntFormError(null);
    setIntProvider(preset);
    setIntName("");
    setWhUrl("");
    setWhSigningSecret("");
    setWhHeaders([{ key: "", value: "" }]);
    setMgApiKey("");
    setMgDomain("");
    setMgFrom("");
    setMgRegion("EU");
    setMgBaseUrl("");
    setTgBotToken("");
    setTgDefaultChatId("");
    setTgBaseUrl("");
    setIntDialogOpen(true);
  }

  function openTestConnectionModal(intg: IntegrationItem) {
    setTestDialogInt(intg);
    setTestResult(null);
    setTestError(null);
    setTestTarget(
      intg.provider === "MAILGUN" ? user?.email || "ops@acme.io" : ""
    );
  }

  async function handleCreateRuleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeWorkspace) return;
    setRuleFormError(null);

    if (!ruleEventName.trim()) {
      toast.error("Event pattern is required");
      return;
    }
    if (!ruleIntegrationId) {
      toast.error("Select a destination integration first");
      return;
    }

    setIsSavingRule(true);
    try {
      let resolvedTemplateId: string | null =
        ruleTemplateId === "__byot__" ? null : ruleTemplateId;

      if (showNewTemplateForm) {
        if (!newTplName.trim() || !newTplBody.trim()) {
          toast.error("Template name and Handlebars body are required");
          setIsSavingRule(false);
          return;
        }
        const createdTpl = await createWorkspaceTemplate(
          accessToken,
          activeWorkspace.id,
          {
            name: newTplName.trim(),
            subjectTemplate: newTplSubject.trim() || undefined,
            bodyTemplate: newTplBody,
          },
          isDemoMode
        );
        resolvedTemplateId = createdTpl.id;
      }

      const created = await createWorkspaceRule(
        accessToken,
        activeWorkspace.id,
        {
          eventName: ruleEventName.trim(),
          integrationId: ruleIntegrationId,
          templateId: resolvedTemplateId,
          targetOverride: ruleTargetOverride.trim() || null,
          isActive: ruleIsActive,
        },
        isDemoMode
      );

      toast.success("Routing rule created", {
        description: `Pattern ${created.eventName} is now active.`,
      });
      setRuleDialogOpen(false);
      triggerReload();
    } catch (err) {
      const normalized = normalizeProblemError(err, "/v1/rules");
      setRuleFormError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsSavingRule(false);
    }
  }

  async function handleToggleRuleActive(
    rule: RoutingRuleItem,
    nextActive: boolean
  ) {
    if (!activeWorkspace) return;
    setBusyItemId(rule.id);
    try {
      await updateWorkspaceRule(
        accessToken,
        activeWorkspace.id,
        rule.id,
        { isActive: nextActive },
        isDemoMode
      );
      setRules((prev) =>
        prev.map((r) =>
          r.id === rule.id ? { ...r, isActive: nextActive } : r
        )
      );
      toast.success(
        nextActive
          ? `Rule ${rule.eventName} enabled`
          : `Rule ${rule.eventName} paused`
      );
    } catch (err) {
      const normalized = normalizeProblemError(err, `/v1/rules/${rule.id}`);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleDeleteRule(rule: RoutingRuleItem) {
    if (!activeWorkspace) return;
    setBusyItemId(rule.id);
    try {
      await deleteWorkspaceRule(
        accessToken,
        activeWorkspace.id,
        rule.id,
        isDemoMode
      );
      setRules((prev) => prev.filter((r) => r.id !== rule.id));
      toast.success(`Deleted rule ${rule.eventName}`);
    } catch (err) {
      const normalized = normalizeProblemError(err, `/v1/rules/${rule.id}`);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleCreateIntegrationSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    if (!activeWorkspace) return;
    setIntFormError(null);

    if (!intName.trim()) {
      toast.error("Integration name is required");
      return;
    }

    let payload: CreateIntegrationInput;

    if (intProvider === "CUSTOM_WEBHOOK") {
      const trimmedUrl = whUrl.trim();
      if (!/^https?:\/\/.+/.test(trimmedUrl)) {
        toast.error("Valid http:// or https:// Webhook URL is required");
        return;
      }
      const customHeaders: Record<string, string> = {};
      for (const pair of whHeaders) {
        if (pair.key.trim() && pair.value.trim()) {
          customHeaders[pair.key.trim()] = pair.value.trim();
        }
      }
      payload = {
        name: intName.trim(),
        channel: "WEBHOOK",
        provider: "CUSTOM_WEBHOOK",
        credentials: {
          url: trimmedUrl,
          ...(Object.keys(customHeaders).length > 0
            ? { headers: customHeaders }
            : {}),
          ...(whSigningSecret.trim()
            ? { signingSecret: whSigningSecret.trim() }
            : {}),
        },
        isActive: true,
      };
    } else if (intProvider === "MAILGUN") {
      if (!mgApiKey.trim() || !mgDomain.trim() || !mgFrom.trim()) {
        toast.error("Mailgun apiKey, domain, and from address are required");
        return;
      }
      payload = {
        name: intName.trim(),
        channel: "EMAIL",
        provider: "MAILGUN",
        credentials: {
          apiKey: mgApiKey.trim(),
          domain: mgDomain.trim(),
          from: mgFrom.trim(),
          region: mgRegion,
          ...(mgBaseUrl.trim() ? { baseUrl: mgBaseUrl.trim() } : {}),
        },
        isActive: true,
      };
    } else {
      if (!tgBotToken.trim()) {
        toast.error("Telegram BotFather token is required");
        return;
      }
      payload = {
        name: intName.trim(),
        channel: "TELEGRAM",
        provider: "TELEGRAM_BOT",
        credentials: {
          botToken: tgBotToken.trim(),
          ...(tgDefaultChatId.trim()
            ? { defaultChatId: tgDefaultChatId.trim() }
            : {}),
          ...(tgBaseUrl.trim() ? { baseUrl: tgBaseUrl.trim() } : {}),
        },
        isActive: true,
      };
    }

    setIsSavingInt(true);
    try {
      const created = await createWorkspaceIntegration(
        accessToken,
        activeWorkspace.id,
        payload,
        isDemoMode
      );
      toast.success(`Connected ${created.name}`, {
        description: "Credentials sealed with AES-256-GCM.",
      });
      setIntDialogOpen(false);
      triggerReload();
    } catch (err) {
      const normalized = normalizeProblemError(err, "/v1/integrations");
      setIntFormError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsSavingInt(false);
    }
  }

  async function handleRunTestPing(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeWorkspace || !testDialogInt) return;
    setTestResult(null);
    setTestError(null);
    setIsTestingInt(true);

    try {
      const res = await testWorkspaceIntegration(
        accessToken,
        activeWorkspace.id,
        testDialogInt.id,
        testTarget.trim() || undefined,
        isDemoMode
      );
      setTestResult(res);
      toast.success("Connectivity check passed", {
        description: `${res.provider} responded HTTP ${res.statusCode} in ${res.durationMs}ms.`,
      });
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/integrations/${testDialogInt.id}/test`
      );
      setTestError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsTestingInt(false);
    }
  }

  async function handleDeleteIntegration(intg: IntegrationItem) {
    if (!activeWorkspace) return;
    setBusyItemId(intg.id);
    try {
      await deleteWorkspaceIntegration(
        accessToken,
        activeWorkspace.id,
        intg.id,
        isDemoMode
      );
      toast.success(`Removed integration "${intg.name}"`);
      triggerReload();
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/integrations/${intg.id}`
      );
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setBusyItemId(null);
    }
  }

  const integrationById = React.useMemo(
    () => new Map(integrations.map((i) => [i.id, i])),
    [integrations]
  );

  const templateById = React.useMemo(
    () => new Map(templates.map((t) => [t.id, t])),
    [templates]
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-sans text-[16px] font-semibold text-text-primary">
            Routing Rules & Outbound Integrations
          </h2>
          <p className="font-sans text-[12.5px] text-text-muted">
            Fan out wildcard domain events to AES-256-GCM sealed Webhook,
            Mailgun, and Telegram providers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAddIntegrationDialog("CUSTOM_WEBHOOK")}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#242429] bg-[#101012] px-3.5 font-sans text-[12.5px] font-semibold text-text-primary transition-colors hover:border-[#3F3F46] hover:bg-[#18181B]"
          >
            <Plug className="size-3.5 text-accent-primary" />
            <span>+ Add Integration</span>
          </button>

          <button
            type="button"
            onClick={openCreateRuleDialog}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-accent-primary px-3.5 font-sans text-[12.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover"
          >
            <Plus className="size-4 stroke-[2.5]" />
            <span>Create Rule</span>
          </button>
        </div>
      </div>

      {/* Tabs: Routing Rules | Outbound Integrations */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(String(val))}
        className="flex flex-col gap-4"
      >
        <TabsList className="h-10 w-full justify-start gap-1 rounded-[10px] border border-[#242429] bg-[#101012] p-1 sm:w-fit">
          <TabsTrigger
            value="rules"
            className="h-8 gap-2 rounded-[7px] px-3.5 font-sans text-[12.5px] data-active:bg-[#18181B] data-active:text-accent-primary"
          >
            <GitBranch className="size-3.5" />
            <span>Routing Rules</span>
            <span className="rounded-[5px] border border-[#242429] bg-[#09090B] px-1.5 py-px font-mono text-[10px] text-text-muted">
              {rules.length}
            </span>
          </TabsTrigger>

          <TabsTrigger
            value="integrations"
            className="h-8 gap-2 rounded-[7px] px-3.5 font-sans text-[12.5px] data-active:bg-[#18181B] data-active:text-accent-primary"
          >
            <Plug className="size-3.5" />
            <span>Integrations</span>
            <span className="rounded-[5px] border border-[#242429] bg-[#09090B] px-1.5 py-px font-mono text-[10px] text-text-muted">
              {integrations.length}
            </span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: ROUTING RULES */}
        <TabsContent value="rules" className="mt-0">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-[12px] border border-[#242429] bg-[#101012] py-16 font-mono text-xs text-text-muted">
              <Loader2 className="size-4 animate-spin text-accent-primary" />
              <span>Loading routing rules…</span>
            </div>
          ) : rules.length === 0 ? (
            <EmptyStateCard
              icon={GitBranch}
              title="No routing rules yet"
              description="Map domain event patterns like order.* or * to your outbound Webhook, Mailgun, or Telegram integrations."
              actionLabel="Create First Rule"
              actionIcon={Plus}
              onAction={openCreateRuleDialog}
            />
          ) : (
            <div className="divide-y divide-[#242429] overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]">
              {rules.map((rule) => {
                const intg = integrationById.get(rule.integrationId);
                const resolvedChannel =
                  intg?.channel ?? rule.channel ?? "WEBHOOK";
                const badgeChannel =
                  resolvedChannel === "EMAIL" ||
                  resolvedChannel === "TELEGRAM" ||
                  resolvedChannel === "WEBHOOK"
                    ? resolvedChannel
                    : "WEBHOOK";
                const tplName =
                  (rule.templateId
                    ? templateById.get(rule.templateId)?.name
                    : null) ?? rule.templateName;

                return (
                  <div
                    key={rule.id}
                    className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-[#18181B]/45 md:flex-row md:items-center"
                  >
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-[6px] border border-accent-primary/35 bg-state-warn-bg px-2.5 py-0.5 font-mono text-[12.5px] font-medium text-accent-primary">
                          {rule.eventName}
                        </span>
                        <span className="font-mono text-xs text-text-muted">
                          &rarr;
                        </span>
                        <ChannelBadge
                          channel={badgeChannel}
                          label={
                            intg?.name ??
                            rule.integrationName ??
                            "Integration"
                          }
                          showMeta={false}
                          size="sm"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-text-muted">
                        <span>
                          target:{" "}
                          <span className="text-text-secondary">
                            {rule.targetOverride ||
                              "envelope / integration default"}
                          </span>
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <FileCode2 className="size-3" />
                          {tplName ? (
                            <span className="text-text-secondary">
                              {tplName}
                            </span>
                          ) : (
                            <span>BYOT (payload)</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 md:justify-end">
                      <StatusBadge
                        status={rule.isActive ? "ACTIVE" : "PAUSED"}
                        size="sm"
                      />
                      <Switch
                        size="sm"
                        aria-label={`Toggle rule ${rule.eventName}`}
                        checked={rule.isActive}
                        disabled={busyItemId === rule.id}
                        onCheckedChange={(checked) =>
                          void handleToggleRuleActive(rule, checked)
                        }
                      />
                      <button
                        type="button"
                        disabled={busyItemId === rule.id}
                        onClick={() => void handleDeleteRule(rule)}
                        aria-label={`Delete rule ${rule.eventName}`}
                        className="inline-flex size-8 items-center justify-center rounded-[7px] border border-[#242429] bg-[#18181B] text-text-muted transition-colors hover:border-state-error-border hover:text-dot-err disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: OUTBOUND INTEGRATIONS */}
        <TabsContent value="integrations" className="mt-0">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-[12px] border border-[#242429] bg-[#101012] py-16 font-mono text-xs text-text-muted">
              <Loader2 className="size-4 animate-spin text-accent-primary" />
              <span>Loading provider vault…</span>
            </div>
          ) : integrations.length === 0 ? (
            <EmptyStateCard
              icon={Plug}
              title="No outbound integrations connected"
              description="Connect a Custom Webhook, Mailgun domain, or Telegram Bot. Credentials are encrypted at rest with AES-256-GCM."
              actionLabel="+ Add Integration"
              actionIcon={Plug}
              onAction={() => openAddIntegrationDialog("CUSTOM_WEBHOOK")}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {integrations.map((intg) => {
                const badgeChannel =
                  intg.channel === "EMAIL" ||
                  intg.channel === "TELEGRAM" ||
                  intg.channel === "WEBHOOK"
                    ? intg.channel
                    : "WEBHOOK";

                return (
                  <div
                    key={intg.id}
                    className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#242429] bg-[#101012] p-4"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="truncate font-sans text-[14px] font-semibold text-text-primary">
                            {intg.name}
                          </span>
                          <span className="truncate font-mono text-[11px] text-text-muted">
                            {intg.targetHint ?? intg.provider}
                          </span>
                        </div>
                        <StatusBadge
                          status={intg.isActive ? "ACTIVE" : "PAUSED"}
                          size="sm"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <ChannelBadge
                          channel={badgeChannel}
                          meta={intg.provider}
                          size="sm"
                        />
                        <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 py-1 font-mono text-[10px] text-text-secondary">
                          <Lock className="size-3 text-dot-ok" />
                          AES-256-GCM sealed
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#242429] pt-3">
                      <button
                        type="button"
                        onClick={() => openTestConnectionModal(intg)}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[7px] border border-[#242429] bg-[#18181B] px-3 font-sans text-xs font-semibold text-text-primary transition-colors hover:border-accent-primary/50"
                      >
                        <PlugZap className="size-3.5 text-accent-primary" />
                        <span>Test Connection</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyItemId === intg.id}
                        onClick={() => void handleDeleteIntegration(intg)}
                        aria-label={`Delete integration ${intg.name}`}
                        className="inline-flex size-8 items-center justify-center rounded-[7px] border border-[#242429] bg-[#18181B] text-text-muted transition-colors hover:border-state-error-border hover:text-dot-err disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* =================================================================== */}
      {/* DIALOG 1: CREATE ROUTING RULE (POST /v1/rules)                      */}
      {/* =================================================================== */}
      <Dialog open={ruleDialogOpen} onOpenChange={setRuleDialogOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-h-[90dvh] w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[520px]"
        >
          <div className="flex items-center justify-between border-b border-[#242429] px-[18px] py-4">
            <div className="flex items-center gap-2">
              <GitBranch className="size-4 text-accent-primary" />
              <DialogTitle className="font-sans text-[14.5px] font-semibold text-text-primary">
                Create Routing Rule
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
            Create an event routing rule matching exact or wildcard event names.
          </DialogDescription>

          <form onSubmit={handleCreateRuleSubmit} className="flex flex-col">
            <div className="flex max-h-[70dvh] flex-col gap-4 overflow-y-auto p-[18px]">
              {ruleFormError && (
                <ProblemDetailsBanner
                  problem={ruleFormError.problem}
                  description={ruleFormError.problem.detail}
                  headers={ruleFormError.headers}
                  showProblemJson={!ruleFormError.isNetworkError}
                  className="p-3.5"
                />
              )}

              {/* Event Pattern */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="rule-event-pattern"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  Event pattern (`eventName`)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WILDCARD_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRuleEventName(preset)}
                      className={cn(
                        "rounded-[6px] border px-2.5 py-0.5 font-mono text-[11px] transition-colors",
                        ruleEventName === preset
                          ? "border-accent-primary bg-state-warn-bg text-accent-primary"
                          : "border-[#242429] bg-[#18181B] text-text-secondary hover:text-text-primary"
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  id="rule-event-pattern"
                  type="text"
                  required
                  placeholder="order.*"
                  value={ruleEventName}
                  onChange={(e) => setRuleEventName(e.target.value)}
                  className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-[12.5px] text-text-primary focus:border-accent-primary focus:outline-none"
                />
                <span className="font-mono text-[10px] text-text-muted">
                  Exact (`order.paid`), dot-prefix wildcard (`order.*`), or
                  global catch-all (`*`).
                </span>
              </div>

              {/* Destination Integration */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="rule-integration"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  Destination integration (`integrationId`)
                </label>
                {integrations.length === 0 ? (
                  <div className="flex items-center justify-between rounded-[8px] border border-dashed border-[#242429] bg-[#18181B] p-3">
                    <span className="font-sans text-xs text-text-muted">
                      No integrations connected yet.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRuleDialogOpen(false);
                        openAddIntegrationDialog("CUSTOM_WEBHOOK");
                      }}
                      className="font-sans text-xs font-semibold text-accent-primary"
                    >
                      + Add Integration
                    </button>
                  </div>
                ) : (
                  <select
                    id="rule-integration"
                    value={ruleIntegrationId}
                    onChange={(e) => setRuleIntegrationId(e.target.value)}
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-sans text-[12.5px] text-text-primary focus:border-accent-primary focus:outline-none"
                  >
                    {integrations.map((intg) => (
                      <option key={intg.id} value={intg.id}>
                        {intg.name} · {intg.provider}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Target Override */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="rule-target-override"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  Target override (optional)
                </label>
                <input
                  id="rule-target-override"
                  type="text"
                  placeholder="payload.customer.email or https://hooks.acme.io/orders"
                  value={ruleTargetOverride}
                  onChange={(e) => setRuleTargetOverride(e.target.value)}
                  className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                />
                <span className="font-mono text-[10px] text-text-muted">
                  Prefix with `payload.` or `recipient.` for dynamic extraction,
                  or enter a static URL/email/chatId.
                </span>
              </div>

              {/* Template Selection / Sandboxed Handlebars */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="rule-template"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Template (`templateId`)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewTemplateForm((prev) => !prev)}
                    className="font-mono text-[10.5px] text-accent-primary hover:underline"
                  >
                    {showNewTemplateForm
                      ? "Use existing / BYOT"
                      : "+ New Handlebars template"}
                  </button>
                </div>

                {!showNewTemplateForm ? (
                  <select
                    id="rule-template"
                    value={ruleTemplateId}
                    onChange={(e) => setRuleTemplateId(e.target.value)}
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-[12px] text-text-primary focus:border-accent-primary focus:outline-none"
                  >
                    <option value="__byot__">
                      None — BYOT (read from event.payload)
                    </option>
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex flex-col gap-2.5 rounded-[9px] border border-[#242429] bg-[#18181B]/70 p-3">
                    <input
                      type="text"
                      placeholder="Template name (e.g. order-paid.hbs)"
                      value={newTplName}
                      onChange={(e) => setNewTplName(e.target.value)}
                      className="h-9 rounded-[7px] border border-[#242429] bg-[#101012] px-2.5 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Email subject (optional, e.g. Order {{orderId}})"
                      value={newTplSubject}
                      onChange={(e) => setNewTplSubject(e.target.value)}
                      className="h-9 rounded-[7px] border border-[#242429] bg-[#101012] px-2.5 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                    <textarea
                      rows={3}
                      spellCheck={false}
                      placeholder="Handlebars body template"
                      value={newTplBody}
                      onChange={(e) => setNewTplBody(e.target.value)}
                      className="rounded-[7px] border border-[#242429] bg-[#101012] p-2.5 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Active Switch */}
              <div className="flex items-center justify-between rounded-[9px] border border-[#242429] bg-[#18181B] px-3.5 py-2.5">
                <div className="flex flex-col">
                  <span className="font-sans text-[12.5px] font-medium text-text-primary">
                    Rule active immediately
                  </span>
                  <span className="font-sans text-[11px] text-text-muted">
                    Enqueues deliveries as soon as matching events arrive
                  </span>
                </div>
                <Switch
                  checked={ruleIsActive}
                  onCheckedChange={setRuleIsActive}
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
                disabled={isSavingRule || integrations.length === 0}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover disabled:opacity-50"
              >
                {isSavingRule && <Loader2 className="size-3.5 animate-spin" />}
                <span>Create Rule</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* =================================================================== */}
      {/* DIALOG 2: ADD INTEGRATION (POST /v1/integrations)                   */}
      {/* =================================================================== */}
      <Dialog open={intDialogOpen} onOpenChange={setIntDialogOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-h-[92dvh] w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[540px]"
        >
          <div className="flex items-center justify-between border-b border-[#242429] px-[18px] py-4">
            <div className="flex items-center gap-2">
              <Plug className="size-4 text-accent-primary" />
              <DialogTitle className="font-sans text-[14.5px] font-semibold text-text-primary">
                Add Outbound Integration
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
            Configure Custom Webhook, Mailgun, or Telegram Bot credentials
            sealed with AES-256-GCM.
          </DialogDescription>

          <form
            onSubmit={handleCreateIntegrationSubmit}
            className="flex flex-col"
          >
            <div className="flex max-h-[72dvh] flex-col gap-4 overflow-y-auto p-[18px]">
              {intFormError && (
                <ProblemDetailsBanner
                  problem={intFormError.problem}
                  description={intFormError.problem.detail}
                  headers={intFormError.headers}
                  showProblemJson={!intFormError.isNetworkError}
                  className="p-3.5"
                />
              )}

              {/* Provider Selector */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: "CUSTOM_WEBHOOK",
                      label: "Webhook",
                      sub: "CUSTOM_WEBHOOK",
                      icon: Webhook,
                    },
                    {
                      id: "MAILGUN",
                      label: "Mailgun",
                      sub: "EMAIL",
                      icon: Mail,
                    },
                    {
                      id: "TELEGRAM_BOT",
                      label: "Telegram",
                      sub: "TELEGRAM_BOT",
                      icon: Send,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = intProvider === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setIntProvider(item.id)}
                      className={cn(
                        "flex flex-col items-start gap-1 rounded-[9px] border p-3 text-left transition-colors",
                        active
                          ? "border-accent-primary bg-state-warn-bg"
                          : "border-[#242429] bg-[#18181B] hover:border-[#3F3F46]"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4",
                          active ? "text-accent-primary" : "text-text-muted"
                        )}
                      />
                      <span className="font-sans text-[12.5px] font-semibold text-text-primary">
                        {item.label}
                      </span>
                      <span className="font-mono text-[9.5px] text-text-muted">
                        {item.sub}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Integration Name */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="int-name"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  Integration name
                </label>
                <input
                  id="int-name"
                  type="text"
                  required
                  placeholder={
                    intProvider === "CUSTOM_WEBHOOK"
                      ? "Order Fulfillment Webhook"
                      : intProvider === "MAILGUN"
                        ? "Transactional Mailgun EU"
                        : "Ops Incident Bot"
                  }
                  value={intName}
                  onChange={(e) => setIntName(e.target.value)}
                  className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-sans text-[13px] text-text-primary focus:border-accent-primary focus:outline-none"
                />
              </div>

              {/* Provider-Specific Credentials (provider-credentials.schema.ts) */}
              {intProvider === "CUSTOM_WEBHOOK" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="wh-url"
                      className="font-sans text-[11.5px] font-medium text-text-secondary"
                    >
                      Endpoint URL (`credentials.url` · required)
                    </label>
                    <input
                      id="wh-url"
                      type="url"
                      required
                      placeholder="https://hooks.acme.io/kestrelmq"
                      value={whUrl}
                      onChange={(e) => setWhUrl(e.target.value)}
                      className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="wh-secret"
                      className="font-sans text-[11.5px] font-medium text-text-secondary"
                    >
                      Per-integration signing secret (optional override)
                    </label>
                    <input
                      id="wh-secret"
                      type="password"
                      placeholder="whsec_optional_override_secret"
                      value={whSigningSecret}
                      onChange={(e) => setWhSigningSecret(e.target.value)}
                      className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-[11.5px] font-medium text-text-secondary">
                        Static HTTP headers (`credentials.headers` · optional)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setWhHeaders((prev) => [
                            ...prev,
                            { key: "", value: "" },
                          ])
                        }
                        className="font-mono text-[10.5px] text-accent-primary"
                      >
                        + Add header
                      </button>
                    </div>
                    {whHeaders.map((pair, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="X-Environment"
                          value={pair.key}
                          onChange={(e) =>
                            setWhHeaders((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, key: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="h-9 flex-1 rounded-[7px] border border-[#242429] bg-[#18181B] px-2.5 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="production"
                          value={pair.value}
                          onChange={(e) =>
                            setWhHeaders((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, value: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="h-9 flex-1 rounded-[7px] border border-[#242429] bg-[#18181B] px-2.5 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}

              {intProvider === "MAILGUN" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mg-apikey"
                      className="font-sans text-[11.5px] font-medium text-text-secondary"
                    >
                      Mailgun Private API Key (`credentials.apiKey` · required)
                    </label>
                    <input
                      id="mg-apikey"
                      type="password"
                      required
                      placeholder="key-8f91c204e7a6b31d59c0e4f2a8b7d613"
                      value={mgApiKey}
                      onChange={(e) => setMgApiKey(e.target.value)}
                      className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="mg-domain"
                        className="font-sans text-[11.5px] font-medium text-text-secondary"
                      >
                        Domain (`credentials.domain` · required)
                      </label>
                      <input
                        id="mg-domain"
                        type="text"
                        required
                        placeholder="mg.acme.io"
                        value={mgDomain}
                        onChange={(e) => setMgDomain(e.target.value)}
                        className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="mg-region"
                        className="font-sans text-[11.5px] font-medium text-text-secondary"
                      >
                        Region (`US` | `EU`)
                      </label>
                      <select
                        id="mg-region"
                        value={mgRegion}
                        onChange={(e) =>
                          setMgRegion(e.target.value as "US" | "EU")
                        }
                        className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                      >
                        <option value="US">US (api.mailgun.net)</option>
                        <option value="EU">EU (api.eu.mailgun.net)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mg-from"
                      className="font-sans text-[11.5px] font-medium text-text-secondary"
                    >
                      Sender RFC 5322 Address (`credentials.from` · required)
                    </label>
                    <input
                      id="mg-from"
                      type="text"
                      required
                      placeholder="Acme Billing <billing@mg.acme.io>"
                      value={mgFrom}
                      onChange={(e) => setMgFrom(e.target.value)}
                      className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mg-baseurl"
                      className="font-sans text-[11.5px] font-medium text-text-secondary"
                    >
                      Custom Base URL override (optional)
                    </label>
                    <input
                      id="mg-baseurl"
                      type="url"
                      placeholder="https://api.eu.mailgun.net"
                      value={mgBaseUrl}
                      onChange={(e) => setMgBaseUrl(e.target.value)}
                      className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                  </div>
                </>
              )}

              {intProvider === "TELEGRAM_BOT" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="tg-token"
                      className="font-sans text-[11.5px] font-medium text-text-secondary"
                    >
                      BotFather Token (`credentials.botToken` · required)
                    </label>
                    <input
                      id="tg-token"
                      type="password"
                      required
                      placeholder="123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw"
                      value={tgBotToken}
                      onChange={(e) => setTgBotToken(e.target.value)}
                      className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="tg-chatid"
                        className="font-sans text-[11.5px] font-medium text-text-secondary"
                      >
                        Default Chat ID (optional)
                      </label>
                      <input
                        id="tg-chatid"
                        type="text"
                        placeholder="-1001982736450"
                        value={tgDefaultChatId}
                        onChange={(e) => setTgDefaultChatId(e.target.value)}
                        className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="tg-baseurl"
                        className="font-sans text-[11.5px] font-medium text-text-secondary"
                      >
                        Bot API Base URL (optional)
                      </label>
                      <input
                        id="tg-baseurl"
                        type="url"
                        placeholder="https://api.telegram.org"
                        value={tgBaseUrl}
                        onChange={(e) => setTgBaseUrl(e.target.value)}
                        className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center gap-2 rounded-[8px] border border-[#242429] bg-[#18181B]/70 px-3 py-2 font-mono text-[10.5px] text-text-muted">
                <Lock className="size-3.5 shrink-0 text-dot-ok" />
                <span>
                  Sealed with AES-256-GCM (12B IV + 16B auth_tag) — never
                  returned in plaintext.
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
                disabled={isSavingInt}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover disabled:opacity-50"
              >
                {isSavingInt && <Loader2 className="size-3.5 animate-spin" />}
                <span>Save Integration</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* =================================================================== */}
      {/* DIALOG 3: TEST CONNECTION (POST /v1/integrations/:id/test)          */}
      {/* =================================================================== */}
      <Dialog
        open={Boolean(testDialogInt)}
        onOpenChange={(open) => {
          if (!open) setTestDialogInt(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[460px]"
        >
          <div className="flex items-center justify-between border-b border-[#242429] px-[18px] py-4">
            <div className="flex items-center gap-2">
              <PlugZap className="size-4 text-accent-primary" />
              <DialogTitle className="font-sans text-[14.5px] font-semibold text-text-primary">
                Test Connection · {testDialogInt?.name}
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
            Send a live connectivity test ping through the selected integration.
          </DialogDescription>

          <form onSubmit={handleRunTestPing} className="flex flex-col">
            <div className="flex flex-col gap-4 p-[18px]">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="test-int-target"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  Target override{" "}
                  {testDialogInt?.provider === "MAILGUN"
                    ? "(required recipient email for Mailgun)"
                    : "(optional URL / chatId override)"}
                </label>
                <input
                  id="test-int-target"
                  type="text"
                  required={testDialogInt?.provider === "MAILGUN"}
                  placeholder={
                    testDialogInt?.provider === "MAILGUN"
                      ? "ops@acme.io"
                      : testDialogInt?.provider === "TELEGRAM_BOT"
                        ? "-1001982736450 (or leave blank for default)"
                        : "https://hooks.acme.io/ping (or leave blank)"
                  }
                  value={testTarget}
                  onChange={(e) => setTestTarget(e.target.value)}
                  className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                />
              </div>

              {testResult && (
                <div className="flex items-start gap-2.5 rounded-[9px] border border-state-success-border bg-state-success-bg p-3.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-state-success" />
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-xs font-semibold text-state-success">
                      200 OK · Provider reachable
                    </span>
                    <span className="font-mono text-[11px] text-text-secondary">
                      provider: {testResult.provider} · upstream HTTP{" "}
                      {testResult.statusCode} · {testResult.durationMs}ms
                    </span>
                  </div>
                </div>
              )}

              {testError && (
                <ProblemDetailsBanner
                  problem={testError.problem}
                  description={testError.problem.detail}
                  headers={testError.headers}
                  showProblemJson={!testError.isNetworkError}
                  className="p-3.5"
                />
              )}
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
                Close
              </DialogClose>
              <button
                type="submit"
                disabled={isTestingInt}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover disabled:opacity-50"
              >
                {isTestingInt ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Pinging…</span>
                  </>
                ) : (
                  <>
                    <PlugZap className="size-3.5" />
                    <span>Send Test Ping</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
