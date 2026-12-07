"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  Braces,
  CheckCircle2,
  Eye,
  FileCode2,
  Filter,
  GitBranch,
  Loader2,
  Lock,
  Mail,
  Pencil,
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
  type CreateIntegrationInput,
  type IntegrationItem,
  type RoutingRuleItem,
  type TemplateItem,
} from "@kestrelmq/api-client";
import { EchoSandboxPanel } from "@/components/dashboard/echo-sandbox-panel";
import { useAuth } from "@/lib/auth-context";
import {
  useCreateIntegration,
  useCreateRule,
  useCreateTemplate,
  useDeleteIntegration,
  useDeleteRule,
  useIntegrationsQuery,
  useResumeIntegration,
  useRulesQuery,
  useTemplatesQuery,
  useTestIntegration,
  useUpdateRule,
} from "@/lib/queries/workspace-data";

const EMPTY_RULES: RoutingRuleItem[] = [];
const EMPTY_INTEGRATIONS: IntegrationItem[] = [];
const EMPTY_TEMPLATES: TemplateItem[] = [];

type ProviderChoice = "CUSTOM_WEBHOOK" | "MAILGUN" | "TELEGRAM_BOT";
type FilterEditorMode = "none" | "visual" | "raw";
type VisualCombinator = "and" | "or";
type VisualOperator = "==" | "!=" | ">" | ">=" | "<" | "<=" | "in" | "exists";

interface VisualConditionRow {
  id: string;
  field: string;
  operator: VisualOperator;
  value: string;
}

const WILDCARD_PRESETS = [
  "order.*",
  "order.paid",
  "user.invited",
  "invoice.*",
  "*",
] as const;

const VISUAL_OPERATORS: readonly { value: VisualOperator; label: string }[] = [
  { value: "==", label: "== (equals)" },
  { value: "!=", label: "!= (not equals)" },
  { value: ">=", label: ">= (at least)" },
  { value: ">", label: "> (greater than)" },
  { value: "<=", label: "<= (at most)" },
  { value: "<", label: "< (less than)" },
  { value: "in", label: "in (one of)" },
  { value: "exists", label: "exists (present)" },
];

const PAYLOAD_TRANSFORM_PRESETS = [
  {
    id: "slack",
    label: "Slack Block Kit JSON",
    template: `{
  "text": "[{{event}}] Order {{payload.orderId}} settled ({{default payload.currency 'USD'}} {{default payload.amount 0}})",
  "blocks": [
    {
      "type": "section",
      "text": {
        "type": "mrkdwn",
        "text": "*{{event}}* · Order \`{{payload.orderId}}\`\\nCustomer: {{default payload.customer.name 'Guest'}} · Amount: *{{default payload.amount 0}}*"
      }
    }
  ]
}`,
  },
  {
    id: "telegram_html",
    label: "Telegram HTML",
    template: `<b>[{{event}}]</b> Order <code>{{payload.orderId}}</code>\nCustomer: {{default payload.customer.name "Guest"}}\nAmount: <b>{{default payload.amount 0}} {{default payload.currency "USD"}}</b>`,
  },
  {
    id: "telegram_json",
    label: "Telegram Bot API JSON",
    template: `{
  "chat_id": "{{default recipient.telegramChatId '-1001234567890'}}",
  "parse_mode": "HTML",
  "text": "<b>[{{event}}]</b> Order <code>{{payload.orderId}}</code> — {{default payload.amount 0}} {{default payload.currency 'USD'}}"
}`,
  },
  {
    id: "webhook_json",
    label: "Custom Webhook JSON",
    template: `{
  "event": "{{event}}",
  "eventId": "{{eventId}}",
  "orderId": "{{payload.orderId}}",
  "customer": "{{default payload.customer.name 'Guest'}}",
  "amount": {{payload.amount}},
  "metadata": {{{json payload}}}
}`,
  },
] as const;

function makeRowId(): string {
  return `cond_${Math.random().toString(36).slice(2, 9)}`;
}

function createDefaultConditionRow(): VisualConditionRow {
  return {
    id: makeRowId(),
    field: "payload.amount",
    operator: ">=",
    value: "500",
  };
}

function parseScalarLiteral(raw: string, numericPreferred = false): unknown {
  const trimmed = raw.trim();
  if (trimmed === "null") return null;
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed.length > 0) {
    const asNumber = Number(trimmed);
    if (Number.isFinite(asNumber)) {
      return asNumber;
    }
  }
  if (
    !numericPreferred &&
    trimmed.startsWith('"') &&
    trimmed.endsWith('"') &&
    trimmed.length >= 2
  ) {
    try {
      return JSON.parse(trimmed) as unknown;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

function parseInListValue(raw: string): unknown[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    const parsed: unknown = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      throw new Error('Value for "in" must be a JSON array or comma-separated list');
    }
    return parsed;
  }
  return trimmed
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .map((entry) => parseScalarLiteral(entry));
}

function compileVisualRowsToJsonLogic(
  combinator: VisualCombinator,
  rows: readonly VisualConditionRow[]
): Record<string, unknown> | null {
  const activeRows = rows.filter((row) => row.field.trim().length > 0);
  if (activeRows.length === 0) {
    return null;
  }

  const expressions = activeRows.map((row): Record<string, unknown> => {
    const path = row.field.trim();
    if (row.operator === "exists") {
      return { "!": [{ missing: [path] }] };
    }
    if (row.operator === "in") {
      return { in: [{ var: path }, parseInListValue(row.value)] };
    }
    const isNumericRel =
      row.operator === ">" ||
      row.operator === ">=" ||
      row.operator === "<" ||
      row.operator === "<=";
    return {
      [row.operator]: [
        { var: path },
        parseScalarLiteral(row.value, isNumericRel),
      ],
    };
  });

  if (expressions.length === 1) {
    return expressions[0]!;
  }
  return { [combinator]: expressions };
}

function parseSinglePredicateNode(
  node: unknown
): Omit<VisualConditionRow, "id"> | null {
  if (!node || typeof node !== "object" || Array.isArray(node)) {
    return null;
  }
  const keys = Object.keys(node);
  if (keys.length !== 1) return null;
  const op = keys[0]!;
  const val = (node as Record<string, unknown>)[op];

  if (op === "!" && Array.isArray(val) && val.length === 1) {
    const inner = val[0];
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      const missingArgs = (inner as Record<string, unknown>)["missing"];
      if (
        Array.isArray(missingArgs) &&
        missingArgs.length === 1 &&
        typeof missingArgs[0] === "string"
      ) {
        return { field: missingArgs[0], operator: "exists", value: "" };
      }
    }
    return null;
  }

  if (
    (op === "==" ||
      op === "!=" ||
      op === ">" ||
      op === ">=" ||
      op === "<" ||
      op === "<=" ||
      op === "in") &&
    Array.isArray(val) &&
    val.length === 2
  ) {
    const lhs = val[0];
    const rhs = val[1];
    if (!lhs || typeof lhs !== "object" || Array.isArray(lhs)) return null;
    const varPath = (lhs as Record<string, unknown>)["var"];
    if (typeof varPath !== "string" || varPath.trim().length === 0) return null;

    if (op === "in") {
      if (!Array.isArray(rhs)) return null;
      return {
        field: varPath,
        operator: "in",
        value: rhs.map((item) => String(item)).join(", "),
      };
    }

    if (rhs !== null && typeof rhs === "object") {
      return null;
    }
    return {
      field: varPath,
      operator: op,
      value: rhs === null ? "null" : String(rhs),
    };
  }

  return null;
}

function tryDecompileVisualCondition(condition: Record<string, unknown>): {
  combinator: VisualCombinator;
  rows: VisualConditionRow[];
} | null {
  const single = parseSinglePredicateNode(condition);
  if (single) {
    return {
      combinator: "and",
      rows: [{ id: makeRowId(), ...single }],
    };
  }

  const keys = Object.keys(condition);
  if (keys.length === 1 && (keys[0] === "and" || keys[0] === "or")) {
    const combinator = keys[0];
    const children = condition[combinator];
    if (!Array.isArray(children) || children.length === 0) return null;
    const parsedRows: VisualConditionRow[] = [];
    for (const child of children) {
      const parsed = parseSinglePredicateNode(child);
      if (!parsed) return null;
      parsedRows.push({ id: makeRowId(), ...parsed });
    }
    return { combinator, rows: parsedRows };
  }

  return null;
}

function hasRuleCondition(
  condition: Record<string, unknown> | null | undefined
): condition is Record<string, unknown> {
  return (
    condition !== null &&
    condition !== undefined &&
    typeof condition === "object" &&
    !Array.isArray(condition) &&
    Object.keys(condition).length > 0
  );
}

function summarizeCondition(condition: Record<string, unknown>): string {
  const decompiled = tryDecompileVisualCondition(condition);
  if (decompiled) {
    const joiner = decompiled.combinator === "or" ? " OR " : " AND ";
    return decompiled.rows
      .map((r) =>
        r.operator === "exists"
          ? `${r.field} exists`
          : `${r.field} ${r.operator} ${r.value}`
      )
      .join(joiner);
  }
  const compact = JSON.stringify(condition);
  return compact.length > 52 ? `${compact.slice(0, 49)}...` : compact;
}

export default function RoutingRulesAndIntegrationsPage() {
  const { activeWorkspace, user } = useAuth();
  const isViewer = activeWorkspace?.role === "VIEWER";

  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = React.useState<string>(() =>
    searchParams.get("tab") === "integrations" ? "integrations" : "rules"
  );
  const rulesQuery = useRulesQuery();
  const integrationsQuery = useIntegrationsQuery();
  const templatesQuery = useTemplatesQuery();
  const rules = rulesQuery.data ?? EMPTY_RULES;
  const integrations = integrationsQuery.data ?? EMPTY_INTEGRATIONS;
  const templates = templatesQuery.data ?? EMPTY_TEMPLATES;
  const isLoading =
    rulesQuery.isLoading ||
    integrationsQuery.isLoading ||
    templatesQuery.isLoading;
  const loadError =
    rulesQuery.problemError ??
    integrationsQuery.problemError ??
    templatesQuery.problemError;

  const createTemplate = useCreateTemplate();
  const createRule = useCreateRule();
  const updateRule = useUpdateRule();
  const deleteRule = useDeleteRule();
  const createIntegration = useCreateIntegration();
  const testIntegration = useTestIntegration();
  const deleteIntegration = useDeleteIntegration();
  const resumeIntegration = useResumeIntegration();

  React.useEffect(() => {
    if (!loadError) return;
    toast.error(loadError.problem.title, {
      description: loadError.problem.detail,
    });
  }, [loadError]);

  const isSavingRule =
    createTemplate.isPending || createRule.isPending || updateRule.isPending;
  const ruleFormError =
    createRule.problemError ??
    updateRule.problemError ??
    createTemplate.problemError;
  const isSavingInt = createIntegration.isPending;
  const intFormError = createIntegration.problemError;
  const testResult = testIntegration.data ?? null;
  const testError = testIntegration.problemError;
  const busyRuleId =
    (updateRule.isPending && updateRule.variables?.ruleId) ||
    (deleteRule.isPending && deleteRule.variables) ||
    null;
  const busyIntegrationId =
    (deleteIntegration.isPending && deleteIntegration.variables) ||
    (resumeIntegration.isPending && resumeIntegration.variables) ||
    null;

  // Create / Edit Rule Dialog state
  const [ruleDialogOpen, setRuleDialogOpen] = React.useState(false);
  const [editingRule, setEditingRule] = React.useState<RoutingRuleItem | null>(
    null
  );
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

  // JSON Content Filter (`condition`) state
  const [filterMode, setFilterMode] = React.useState<FilterEditorMode>("none");
  const [visualCombinator, setVisualCombinator] =
    React.useState<VisualCombinator>("and");
  const [visualRows, setVisualRows] = React.useState<VisualConditionRow[]>(() => [
    createDefaultConditionRow(),
  ]);
  const [rawConditionJson, setRawConditionJson] = React.useState(
    '{\n  ">=": [{ "var": "payload.amount" }, 500]\n}'
  );

  // Outbound Payload Transform (`payloadTransform`) state
  const [rulePayloadTransform, setRulePayloadTransform] = React.useState("");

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

  // Test Connection Dialog state
  const [testDialogInt, setTestDialogInt] =
    React.useState<IntegrationItem | null>(null);
  const [testTarget, setTestTarget] = React.useState("");

  const compiledVisualPreview = React.useMemo(() => {
    if (filterMode !== "visual") return null;
    try {
      return {
        ast: compileVisualRowsToJsonLogic(visualCombinator, visualRows),
        error: null,
      };
    } catch (err: unknown) {
      return {
        ast: null,
        error: err instanceof Error ? err.message : "Invalid filter value",
      };
    }
  }, [filterMode, visualCombinator, visualRows]);

  function openCreateRuleDialog() {
    if (isViewer) return;
    createRule.reset();
    updateRule.reset();
    createTemplate.reset();
    setEditingRule(null);
    setRuleEventName("order.*");
    setRuleIntegrationId(integrations[0]?.id ?? "");
    setRuleTargetOverride("");
    setRuleTemplateId("__byot__");
    setRuleIsActive(true);
    setShowNewTemplateForm(false);
    setFilterMode("none");
    setVisualCombinator("and");
    setVisualRows([createDefaultConditionRow()]);
    setRawConditionJson('{\n  ">=": [{ "var": "payload.amount" }, 500]\n}');
    setRulePayloadTransform("");
    setRuleDialogOpen(true);
  }

  function openEditRuleDialog(rule: RoutingRuleItem) {
    if (isViewer) return;
    createRule.reset();
    updateRule.reset();
    createTemplate.reset();
    setEditingRule(rule);
    setRuleEventName(rule.eventName);
    setRuleIntegrationId(rule.integrationId);
    setRuleTargetOverride(rule.targetOverride ?? "");
    setRuleTemplateId(rule.templateId ?? "__byot__");
    setRuleIsActive(rule.isActive);
    setShowNewTemplateForm(false);

    if (hasRuleCondition(rule.condition)) {
      const decompiled = tryDecompileVisualCondition(rule.condition);
      setRawConditionJson(JSON.stringify(rule.condition, null, 2));
      if (decompiled) {
        setFilterMode("visual");
        setVisualCombinator(decompiled.combinator);
        setVisualRows(decompiled.rows);
      } else {
        setFilterMode("raw");
        setVisualCombinator("and");
        setVisualRows([createDefaultConditionRow()]);
      }
    } else {
      setFilterMode("none");
      setVisualCombinator("and");
      setVisualRows([createDefaultConditionRow()]);
      setRawConditionJson('{\n  ">=": [{ "var": "payload.amount" }, 500]\n}');
    }

    setRulePayloadTransform(rule.payloadTransform ?? "");
    setRuleDialogOpen(true);
  }

  function handleFilterModeSwitch(nextMode: FilterEditorMode) {
    if (nextMode === "raw" && filterMode === "visual") {
      try {
        const compiled = compileVisualRowsToJsonLogic(
          visualCombinator,
          visualRows
        );
        if (compiled) {
          setRawConditionJson(JSON.stringify(compiled, null, 2));
        }
      } catch {
        // Keep current raw JSON when visual rows have an incomplete literal
      }
    } else if (nextMode === "visual" && filterMode === "raw") {
      try {
        const parsed: unknown = JSON.parse(rawConditionJson);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const decompiled = tryDecompileVisualCondition(
            parsed as Record<string, unknown>
          );
          if (decompiled) {
            setVisualCombinator(decompiled.combinator);
            setVisualRows(decompiled.rows);
          }
        }
      } catch {
        // Keep current visual rows
      }
    }
    setFilterMode(nextMode);
  }

  function openAddIntegrationDialog(preset: ProviderChoice = "CUSTOM_WEBHOOK") {
    if (isViewer) return;
    createIntegration.reset();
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
    if (isViewer) return;
    setTestDialogInt(intg);
    testIntegration.reset();
    setTestTarget(
      intg.provider === "MAILGUN" ? user?.email || "ops@example.com" : ""
    );
  }

  function resolveConditionForSubmit(): {
    ok: true;
    condition: Record<string, unknown> | null;
  } | { ok: false } {
    if (filterMode === "none") {
      return { ok: true, condition: null };
    }

    if (filterMode === "visual") {
      for (const row of visualRows) {
        if (!row.field.trim()) {
          toast.error("Every condition row requires a field path (e.g. payload.amount)");
          return { ok: false };
        }
        if (row.operator !== "exists" && !row.value.trim()) {
          toast.error(`Enter a comparison value for "${row.field.trim()}"`);
          return { ok: false };
        }
      }
      try {
        const compiled = compileVisualRowsToJsonLogic(
          visualCombinator,
          visualRows
        );
        return { ok: true, condition: compiled };
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Invalid visual filter condition"
        );
        return { ok: false };
      }
    }

    const trimmedRaw = rawConditionJson.trim();
    if (!trimmedRaw) {
      return { ok: true, condition: null };
    }

    try {
      const parsed: unknown = JSON.parse(trimmedRaw);
      if (parsed === null) {
        return { ok: true, condition: null };
      }
      if (typeof parsed !== "object" || Array.isArray(parsed)) {
        toast.error("Raw JsonLogic condition must be a JSON object");
        return { ok: false };
      }
      const record = parsed as Record<string, unknown>;
      return {
        ok: true,
        condition: Object.keys(record).length > 0 ? record : null,
      };
    } catch {
      toast.error("Raw JsonLogic filter is not valid JSON");
      return { ok: false };
    }
  }

  function handleSaveRuleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeWorkspace || isViewer) return;
    createRule.reset();
    updateRule.reset();
    createTemplate.reset();

    if (!ruleEventName.trim()) {
      toast.error("Event pattern is required");
      return;
    }
    if (!ruleIntegrationId) {
      toast.error("Select a destination integration first");
      return;
    }

    const resolvedCondition = resolveConditionForSubmit();
    if (!resolvedCondition.ok) {
      return;
    }

    const normalizedTransform = rulePayloadTransform.trim() || null;

    const persistRule = (templateId: string | null) => {
      if (editingRule) {
        updateRule.mutate(
          {
            ruleId: editingRule.id,
            patch: {
              eventName: ruleEventName.trim(),
              integrationId: ruleIntegrationId,
              templateId,
              targetOverride: ruleTargetOverride.trim() || null,
              condition: resolvedCondition.condition,
              payloadTransform: normalizedTransform,
              isActive: ruleIsActive,
            },
          },
          {
            onSuccess: (updated) => {
              toast.success("Routing rule updated", {
                description: `Pattern ${updated.eventName} saved.`,
              });
              setRuleDialogOpen(false);
              setEditingRule(null);
            },
          }
        );
        return;
      }

      createRule.mutate(
        {
          eventName: ruleEventName.trim(),
          integrationId: ruleIntegrationId,
          templateId,
          targetOverride: ruleTargetOverride.trim() || null,
          ...(resolvedCondition.condition !== null
            ? { condition: resolvedCondition.condition }
            : {}),
          ...(normalizedTransform !== null
            ? { payloadTransform: normalizedTransform }
            : {}),
          isActive: ruleIsActive,
        },
        {
          onSuccess: (created) => {
            toast.success("Routing rule created", {
              description: `Pattern ${created.eventName} is now active.`,
            });
            setRuleDialogOpen(false);
          },
        }
      );
    };

    if (!showNewTemplateForm) {
      persistRule(ruleTemplateId === "__byot__" ? null : ruleTemplateId);
      return;
    }
    if (!newTplName.trim() || !newTplBody.trim()) {
      toast.error("Template name and Handlebars body are required");
      return;
    }
    createTemplate.mutate(
      {
        name: newTplName.trim(),
        subjectTemplate: newTplSubject.trim() || undefined,
        bodyTemplate: newTplBody,
      },
      { onSuccess: (tpl) => persistRule(tpl.id) }
    );
  }

  function handleToggleRuleActive(rule: RoutingRuleItem, nextActive: boolean) {
    if (isViewer) return;
    updateRule.mutate(
      { ruleId: rule.id, patch: { isActive: nextActive } },
      {
        onSuccess: () =>
          toast.success(
            nextActive
              ? `Rule ${rule.eventName} enabled`
              : `Rule ${rule.eventName} paused`
          ),
      }
    );
  }

  function handleDeleteRule(rule: RoutingRuleItem) {
    if (isViewer) return;
    deleteRule.mutate(rule.id, {
      onSuccess: () => toast.success(`Deleted rule ${rule.eventName}`),
    });
  }

  function handleCreateIntegrationSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeWorkspace || isViewer) return;
    createIntegration.reset();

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

    createIntegration.mutate(payload, {
      onSuccess: (created) => {
        toast.success(`Connected ${created.name}`, {
          description: "Credentials sealed with AES-256-GCM.",
        });
        setIntDialogOpen(false);
      },
    });
  }

  function handleRunTestPing(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!testDialogInt || isViewer) return;
    testIntegration.mutate(
      {
        integrationId: testDialogInt.id,
        target: testTarget.trim() || undefined,
      },
      {
        onSuccess: (res) =>
          toast.success("Connectivity check passed", {
            description: `${res.provider} responded HTTP ${res.statusCode} in ${res.durationMs}ms.`,
          }),
      }
    );
  }

  function handleResumeIntegration(intg: IntegrationItem) {
    if (isViewer) return;
    resumeIntegration.mutate(intg.id, {
      onSuccess: () => toast.success(`Resumed integration "${intg.name}"`),
    });
  }

  function handleDeleteIntegration(intg: IntegrationItem) {
    if (isViewer) return;
    deleteIntegration.mutate(intg.id, {
      onSuccess: () => toast.success(`Removed integration "${intg.name}"`),
    });
  }

  const integrationById = new Map(integrations.map((i) => [i.id, i]));
  const templateById = new Map(templates.map((t) => [t.id, t]));

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-sans text-[16px] font-semibold text-text-primary">
            Routing Rules & Outbound Integrations
          </h2>
          <p className="font-sans text-[12.5px] text-text-muted">
            Filter events by JSON payload predicates and transform outbound
            Webhook, Slack, Mailgun, and Telegram payloads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isViewer ? (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#242429] bg-[#101012] px-3 font-mono text-[11px] text-text-muted">
              <Eye className="size-3.5 text-accent-primary" />
              <span>VIEWER · Read-only access</span>
            </span>
          ) : (
            <>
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
            </>
          )}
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
              actionLabel={isViewer ? undefined : "Create First Rule"}
              actionIcon={isViewer ? undefined : Plus}
              onAction={isViewer ? undefined : openCreateRuleDialog}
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
                const ruleCondition = hasRuleCondition(rule.condition)
                  ? rule.condition
                  : null;
                const hasTransform = Boolean(rule.payloadTransform?.trim());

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

                        {ruleCondition && (
                          <span
                            title={JSON.stringify(ruleCondition)}
                            className="inline-flex max-w-[280px] items-center gap-1 rounded-[6px] border border-[#242429] bg-[#18181B] px-2 py-0.5 font-mono text-[10.5px] text-text-secondary"
                          >
                            <Filter className="size-3 shrink-0 text-accent-primary" />
                            <span className="truncate">
                              {summarizeCondition(ruleCondition)}
                            </span>
                          </span>
                        )}

                        {hasTransform && (
                          <span
                            title="Inline Handlebars/JSON payloadTransform active"
                            className="inline-flex items-center gap-1 rounded-[6px] border border-accent-primary/35 bg-state-warn-bg px-2 py-0.5 font-mono text-[10.5px] text-accent-primary"
                          >
                            <Braces className="size-3 shrink-0" />
                            <span>Payload Transform</span>
                          </span>
                        )}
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
                          {hasTransform ? (
                            <span className="text-text-secondary">
                              inline payloadTransform
                              {tplName ? ` (+ ${tplName} subject)` : ""}
                            </span>
                          ) : tplName ? (
                            <span className="text-text-secondary">
                              {tplName}
                            </span>
                          ) : (
                            <span>BYOT (payload)</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2.5 md:justify-end">
                      <StatusBadge
                        status={rule.isActive ? "ACTIVE" : "PAUSED"}
                        size="sm"
                      />
                      {!isViewer && (
                        <>
                          <Switch
                            size="sm"
                            aria-label={`Toggle rule ${rule.eventName}`}
                            checked={rule.isActive}
                            disabled={busyRuleId === rule.id}
                            onCheckedChange={(checked) =>
                              void handleToggleRuleActive(rule, checked)
                            }
                          />
                          <button
                            type="button"
                            disabled={busyRuleId === rule.id}
                            onClick={() => openEditRuleDialog(rule)}
                            aria-label={`Edit rule ${rule.eventName}`}
                            className="inline-flex size-8 items-center justify-center rounded-[7px] border border-[#242429] bg-[#18181B] text-text-muted transition-colors hover:border-accent-primary/50 hover:text-text-primary disabled:opacity-40"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyRuleId === rule.id}
                            onClick={() => void handleDeleteRule(rule)}
                            aria-label={`Delete rule ${rule.eventName}`}
                            className="inline-flex size-8 items-center justify-center rounded-[7px] border border-[#242429] bg-[#18181B] text-text-muted transition-colors hover:border-state-error-border hover:text-dot-err disabled:opacity-40"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: OUTBOUND INTEGRATIONS */}
        <TabsContent value="integrations" className="mt-0 flex flex-col gap-4">
          {!isViewer && <EchoSandboxPanel />}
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
              actionLabel={isViewer ? undefined : "+ Add Integration"}
              actionIcon={isViewer ? undefined : Plug}
              onAction={
                isViewer
                  ? undefined
                  : () => openAddIntegrationDialog("CUSTOM_WEBHOOK")
              }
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

                      {!intg.isActive && intg.pausedReason && (
                        <span
                          className="inline-flex w-fit max-w-full items-center gap-1 rounded-[6px] border border-state-error-border bg-state-error-bg px-2.5 py-1 font-mono text-[10px] text-state-error"
                          title={intg.pausedReason}
                        >
                          <span className="truncate">
                            Paused: {intg.pausedReason}
                          </span>
                        </span>
                      )}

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

                    {!isViewer && (
                      <div className="flex items-center justify-between gap-2 border-t border-[#242429] pt-3">
                        <button
                          type="button"
                          onClick={() => openTestConnectionModal(intg)}
                          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[7px] border border-[#242429] bg-[#18181B] px-3 font-sans text-xs font-semibold text-text-primary transition-colors hover:border-accent-primary/50"
                        >
                          <PlugZap className="size-3.5 text-accent-primary" />
                          <span>Test Connection</span>
                        </button>

                        {!intg.isActive && (
                          <button
                            type="button"
                            disabled={busyIntegrationId === intg.id}
                            onClick={() => handleResumeIntegration(intg)}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[7px] border border-accent-primary/50 bg-[#18181B] px-3 font-sans text-xs font-semibold text-accent-primary transition-colors hover:bg-[#101012] disabled:opacity-40"
                          >
                            <span>Resume</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busyIntegrationId === intg.id}
                          onClick={() => void handleDeleteIntegration(intg)}
                          aria-label={`Delete integration ${intg.name}`}
                          className="inline-flex size-8 items-center justify-center rounded-[7px] border border-[#242429] bg-[#18181B] text-text-muted transition-colors hover:border-state-error-border hover:text-dot-err disabled:opacity-40"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* =================================================================== */}
      {/* DIALOG 1: CREATE / EDIT ROUTING RULE (POST / PATCH /v1/rules)        */}
      {/* =================================================================== */}
      <Dialog open={ruleDialogOpen} onOpenChange={setRuleDialogOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-h-[92dvh] w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[640px]"
        >
          <div className="flex items-center justify-between border-b border-[#242429] px-[18px] py-4">
            <div className="flex items-center gap-2">
              <GitBranch className="size-4 text-accent-primary" />
              <DialogTitle className="font-sans text-[14.5px] font-semibold text-text-primary">
                {editingRule ? "Edit Routing Rule" : "Create Routing Rule"}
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
            Configure event pattern, destination integration, optional JsonLogic
            content filter, and outbound payload transformation.
          </DialogDescription>

          <form onSubmit={handleSaveRuleSubmit} className="flex flex-col">
            <div className="flex max-h-[74dvh] flex-col gap-4 overflow-y-auto p-[18px]">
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

              {/* JSON Content Filter (`condition`) */}
              <div className="flex flex-col gap-2.5 rounded-[10px] border border-[#242429] bg-[#18181B]/55 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Filter className="size-3.5 text-accent-primary" />
                    <span className="font-sans text-[12px] font-semibold text-text-primary">
                      JSON Content Filter (`condition`)
                    </span>
                  </div>

                  <div className="inline-flex rounded-[7px] border border-[#242429] bg-[#101012] p-0.5">
                    {(
                      [
                        { id: "none", label: "All Events" },
                        { id: "visual", label: "Visual Builder" },
                        { id: "raw", label: "Raw JsonLogic" },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => handleFilterModeSwitch(mode.id)}
                        className={cn(
                          "rounded-[5px] px-2.5 py-1 font-mono text-[10.5px] transition-colors",
                          filterMode === mode.id
                            ? "bg-[#18181B] font-semibold text-accent-primary"
                            : "text-text-muted hover:text-text-primary"
                        )}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filterMode === "none" && (
                  <span className="font-mono text-[10.5px] text-text-muted">
                    No payload filter — every event matching `eventName` is
                    routed to this destination.
                  </span>
                )}

                {filterMode === "visual" && (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="font-mono text-[10.5px] text-text-muted">
                          Match
                        </span>
                        {(["and", "or"] as const).map((comb) => (
                          <button
                            key={comb}
                            type="button"
                            onClick={() => setVisualCombinator(comb)}
                            className={cn(
                              "rounded-[5px] border px-2 py-0.5 font-mono text-[10px] uppercase",
                              visualCombinator === comb
                                ? "border-accent-primary bg-state-warn-bg text-accent-primary"
                                : "border-[#242429] bg-[#101012] text-text-muted"
                            )}
                          >
                            {comb === "and" ? "ALL (AND)" : "ANY (OR)"}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setVisualRows((prev) => [
                            ...prev,
                            {
                              id: makeRowId(),
                              field: "payload.tier",
                              operator: "==",
                              value: "PRO",
                            },
                          ])
                        }
                        className="font-mono text-[10.5px] text-accent-primary hover:underline"
                      >
                        + Add Condition
                      </button>
                    </div>

                    {visualRows.map((row) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px_1fr_32px]"
                      >
                        <input
                          type="text"
                          placeholder="payload.amount"
                          aria-label="Filter field path"
                          value={row.field}
                          onChange={(e) =>
                            setVisualRows((prev) =>
                              prev.map((item) =>
                                item.id === row.id
                                  ? { ...item, field: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="h-9 rounded-[7px] border border-[#242429] bg-[#101012] px-2.5 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                        />

                        <select
                          aria-label="Filter operator"
                          value={row.operator}
                          onChange={(e) =>
                            setVisualRows((prev) =>
                              prev.map((item) =>
                                item.id === row.id
                                  ? {
                                      ...item,
                                      operator: e.target.value as VisualOperator,
                                    }
                                  : item
                              )
                            )
                          }
                          className="h-9 rounded-[7px] border border-[#242429] bg-[#101012] px-2 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                        >
                          {VISUAL_OPERATORS.map((op) => (
                            <option key={op.value} value={op.value}>
                              {op.label}
                            </option>
                          ))}
                        </select>

                        {row.operator === "exists" ? (
                          <div className="flex h-9 items-center rounded-[7px] border border-[#242429] bg-[#101012]/60 px-2.5 font-mono text-[11px] text-text-muted">
                            not missing / null
                          </div>
                        ) : (
                          <input
                            type="text"
                            aria-label="Filter comparison value"
                            placeholder={
                              row.operator === "in"
                                ? "PRO, ENTERPRISE"
                                : "500"
                            }
                            value={row.value}
                            onChange={(e) =>
                              setVisualRows((prev) =>
                                prev.map((item) =>
                                  item.id === row.id
                                    ? { ...item, value: e.target.value }
                                    : item
                                )
                              )
                            }
                            className="h-9 rounded-[7px] border border-[#242429] bg-[#101012] px-2.5 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                          />
                        )}

                        <button
                          type="button"
                          aria-label="Remove condition row"
                          disabled={visualRows.length <= 1}
                          onClick={() =>
                            setVisualRows((prev) =>
                              prev.filter((item) => item.id !== row.id)
                            )
                          }
                          className="inline-flex size-9 items-center justify-center rounded-[7px] border border-[#242429] bg-[#101012] text-text-muted hover:text-dot-err disabled:opacity-35"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ))}

                    {compiledVisualPreview?.error ? (
                      <span className="font-mono text-[10.5px] text-state-error">
                        {compiledVisualPreview.error}
                      </span>
                    ) : (
                      compiledVisualPreview?.ast && (
                        <pre className="overflow-x-auto rounded-[7px] border border-[#242429] bg-[#09090B] px-2.5 py-1.5 font-mono text-[10.5px] text-text-muted">
                          {JSON.stringify(compiledVisualPreview.ast)}
                        </pre>
                      )
                    )}
                  </div>
                )}

                {filterMode === "raw" && (
                  <div className="flex flex-col gap-1.5">
                    <textarea
                      rows={4}
                      spellCheck={false}
                      aria-label="Raw JsonLogic AST"
                      placeholder='{ ">=": [{ "var": "payload.amount" }, 500] }'
                      value={rawConditionJson}
                      onChange={(e) => setRawConditionJson(e.target.value)}
                      className="rounded-[7px] border border-[#242429] bg-[#101012] p-2.5 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                    />
                    <span className="font-mono text-[10px] text-text-muted">
                      Evaluated against `{`{ event, payload, recipient }`}`.
                      Unmatched events skip Delivery creation and BullMQ
                      dispatch cleanly.
                    </span>
                  </div>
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
                  placeholder="payload.customer.email or https://hooks.example.com/orders"
                  value={ruleTargetOverride}
                  onChange={(e) => setRuleTargetOverride(e.target.value)}
                  className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                />
                <span className="font-mono text-[10px] text-text-muted">
                  Prefix with `payload.` or `recipient.` for dynamic extraction,
                  or enter a static URL/email/chatId.
                </span>
              </div>

              {/* Outbound Payload Transform (`payloadTransform`) */}
              <div className="flex flex-col gap-2.5 rounded-[10px] border border-[#242429] bg-[#18181B]/55 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Braces className="size-3.5 text-accent-primary" />
                    <label
                      htmlFor="rule-payload-transform"
                      className="font-sans text-[12px] font-semibold text-text-primary"
                    >
                      Outbound Payload Transform (`payloadTransform` · optional)
                    </label>
                  </div>
                  {rulePayloadTransform.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRulePayloadTransform("")}
                      className="font-mono text-[10.5px] text-text-muted hover:text-text-primary"
                    >
                      Clear transform
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PAYLOAD_TRANSFORM_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setRulePayloadTransform(preset.template)}
                      className="rounded-[6px] border border-[#242429] bg-[#101012] px-2.5 py-1 font-mono text-[10.5px] text-text-secondary transition-colors hover:border-accent-primary/50 hover:text-accent-primary"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <textarea
                  id="rule-payload-transform"
                  rows={5}
                  spellCheck={false}
                  placeholder="Leave blank to use the selected Template or BYOT raw event.payload, or enter a Slack / Telegram / Webhook Handlebars transform…"
                  value={rulePayloadTransform}
                  onChange={(e) => setRulePayloadTransform(e.target.value)}
                  className="rounded-[7px] border border-[#242429] bg-[#101012] p-2.5 font-mono text-xs text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                />

                <span className="font-mono text-[10px] text-text-muted">
                  Supports `{"{{payload.*}}"}`, `{"{{recipient.*}}"}`, `
                  {"{{event}}"}`, `{"{{eventId}}"}`, `
                  {'{{default payload.name "Guest"}}'}`, and `
                  {"{{{json payload.items}}}"}`. Webhook JSON strings are
                  escaped safely without HTML entities.
                </span>
              </div>

              {/* Template Selection / Sandboxed Handlebars */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="rule-template"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Reusable Template (`templateId`)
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
                      None — BYOT (or inline payloadTransform above)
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
                    Rule active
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
                <span>{editingRule ? "Save Changes" : "Create Rule"}</span>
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
                      placeholder="https://hooks.example.com/kestrelmq"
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
                        placeholder="mg.example.com"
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
                      placeholder="Billing <billing@mg.example.com>"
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
                      ? "ops@example.com"
                      : testDialogInt?.provider === "TELEGRAM_BOT"
                        ? "-1001982736450 (or leave blank for default)"
                        : "https://hooks.example.com/ping (or leave blank)"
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
                disabled={testIntegration.isPending}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover disabled:opacity-50"
              >
                {testIntegration.isPending ? (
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
