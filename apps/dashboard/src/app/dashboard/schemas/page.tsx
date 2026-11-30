"use client";

import * as React from "react";
import {
  Braces,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Trash2,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyStateCard } from "@kestrelmq/ui/components/kestrel/empty-state-card";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import { StatusBadge } from "@kestrelmq/ui/components/kestrel/status-badge";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  deleteWorkspaceSchema,
  fetchWorkspaceSchemas,
  inferWorkspaceSchema,
  normalizeProblemError,
  upsertWorkspaceSchema,
  type EventSchemaItem,
  type NormalizedProblemError,
  type SchemaValidationMode,
} from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";

const VALIDATION_MODES: readonly SchemaValidationMode[] = [
  "DISABLED",
  "WARN",
  "STRICT",
];

const VALIDATION_HINTS: Record<SchemaValidationMode, string> = {
  DISABLED:
    "DISABLED skips Ajv runtime enforcement while advertising dot-path variables to templates and MCP.",
  WARN: "WARN accepts mismatched payloads (202 Accepted) and logs Ajv issues to events.schema_warnings.",
  STRICT:
    "STRICT rejects invalid payloads at ingestion with 400 Bad Request + RFC 9457 Ajv error details.",
};

const NEW_SAMPLE_TEMPLATE = JSON.stringify(
  {
    invoiceId: "inv_2048",
    amount: 299.0,
    currency: "USD",
    customer: {
      name: "Grace Hopper",
      email: "grace@acme.io",
    },
  },
  null,
  2
);

interface ExtractedVarMeta {
  path: string;
  type: string;
  required: boolean;
}

function extractVariableDetails(
  variables: string[],
  jsonSchema: Record<string, unknown> | null
): ExtractedVarMeta[] {
  return variables.map((dotPath) => {
    const segments = dotPath.split(".");
    let cursor: Record<string, unknown> | null = jsonSchema;
    let resolvedType = "any";
    let isRequired = false;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (!cursor || typeof cursor !== "object") break;
      const reqList = Array.isArray(cursor.required) ? cursor.required : [];
      const props =
        typeof cursor.properties === "object" && cursor.properties !== null
          ? (cursor.properties as Record<string, unknown>)
          : null;
      if (!props || !(seg in props)) break;

      const child = props[seg] as Record<string, unknown>;
      if (i === segments.length - 1) {
        resolvedType =
          typeof child?.type === "string" ? child.type : "object";
        isRequired = reqList.includes(seg);
      } else {
        cursor = child;
      }
    }

    return {
      path: dotPath,
      type: resolvedType,
      required: isRequired,
    };
  });
}

export default function EventSchemasPage() {
  const { accessToken, activeWorkspace, isDemoMode } = useAuth();

  const [schemas, setSchemas] = React.useState<EventSchemaItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [reloadTick, setReloadTick] = React.useState(0);

  // Selected schema ID or "__new__" for drafting a new contract
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [eventName, setEventName] = React.useState("order.paid");
  const [validationMode, setValidationMode] =
    React.useState<SchemaValidationMode>("STRICT");
  const [sampleText, setSampleText] = React.useState(NEW_SAMPLE_TEMPLATE);
  const [schemaText, setSchemaText] = React.useState("{}");
  const [variables, setVariables] = React.useState<string[]>([]);

  const [isInferring, setIsInferring] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [apiError, setApiError] =
    React.useState<NormalizedProblemError | null>(null);

  const applySchemaToEditor = React.useCallback((item: EventSchemaItem) => {
    setSelectedId(item.id);
    setEventName(item.eventName);
    setValidationMode(item.validationMode);
    setSampleText(JSON.stringify(item.samplePayload ?? {}, null, 2));
    setSchemaText(JSON.stringify(item.jsonSchema ?? {}, null, 2));
    setVariables(item.variables ?? []);
    setApiError(null);
  }, []);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    let cancelled = false;

    async function loadSchemas() {
      try {
        const list = await fetchWorkspaceSchemas(
          accessToken,
          activeWorkspace!.id,
          isDemoMode
        );
        if (!cancelled) {
          setSchemas(list);
          if (list.length > 0) {
            const current =
              list.find((s) => s.id === selectedId) ?? list[0];
            applySchemaToEditor(current);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setApiError(normalizeProblemError(err, "/v1/schemas"));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadSchemas();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, activeWorkspace, isDemoMode, reloadTick]);

  function startNewContract() {
    setSelectedId("__new__");
    setEventName("invoice.created");
    setValidationMode("STRICT");
    setSampleText(NEW_SAMPLE_TEMPLATE);
    setSchemaText(
      JSON.stringify(
        {
          $schema: "http://json-schema.org/draft-07/schema#",
          type: "object",
          properties: {
            invoiceId: { type: "string" },
            amount: { type: "number" },
          },
          required: ["invoiceId", "amount"],
        },
        null,
        2
      )
    );
    setVariables(["amount", "invoiceId"]);
    setApiError(null);
  }

  const parsedSample = React.useMemo(() => {
    try {
      const val: unknown = JSON.parse(sampleText);
      if (typeof val === "object" && val !== null && !Array.isArray(val)) {
        return { ok: true, data: val as Record<string, unknown>, error: null };
      }
      return {
        ok: false,
        data: null,
        error: "Sample payload must be a JSON object ({ ... }).",
      };
    } catch (err) {
      return {
        ok: false,
        data: null,
        error: err instanceof Error ? err.message : "Invalid JSON syntax.",
      };
    }
  }, [sampleText]);

  const parsedJsonSchema = React.useMemo(() => {
    try {
      const val: unknown = JSON.parse(schemaText);
      if (typeof val === "object" && val !== null && !Array.isArray(val)) {
        return { ok: true, data: val as Record<string, unknown>, error: null };
      }
      return {
        ok: false,
        data: null,
        error: "JSON Schema root must be a JSON object.",
      };
    } catch (err) {
      return {
        ok: false,
        data: null,
        error: err instanceof Error ? err.message : "Invalid JSON syntax.",
      };
    }
  }, [schemaText]);

  const variableDetails = React.useMemo(
    () => extractVariableDetails(variables, parsedJsonSchema.data),
    [variables, parsedJsonSchema.data]
  );

  async function handleInferFromSample() {
    if (!activeWorkspace) return;
    if (!parsedSample.ok || !parsedSample.data) {
      toast.error("Invalid Sample Payload JSON", {
        description: parsedSample.error ?? "Fix sample JSON syntax first.",
      });
      return;
    }

    setApiError(null);
    setIsInferring(true);
    try {
      const inferred = await inferWorkspaceSchema(
        accessToken,
        activeWorkspace.id,
        parsedSample.data,
        isDemoMode
      );
      setSchemaText(JSON.stringify(inferred.jsonSchema, null, 2));
      setVariables(inferred.variables);
      toast.success("Draft-07 JSON Schema inferred", {
        description: `Extracted ${inferred.variables.length} dot-path variables.`,
      });
    } catch (err) {
      const normalized = normalizeProblemError(err, "/v1/schemas/infer");
      setApiError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsInferring(false);
    }
  }

  async function handleSaveSchema() {
    if (!activeWorkspace) return;
    if (!eventName.trim()) {
      toast.error("Event name is required");
      return;
    }
    if (!parsedSample.ok || !parsedSample.data) {
      toast.error("Sample payload JSON is invalid");
      return;
    }
    if (!parsedJsonSchema.ok || !parsedJsonSchema.data) {
      toast.error("Draft-07 JSON Schema is invalid");
      return;
    }

    setApiError(null);
    setIsSaving(true);
    try {
      const saved = await upsertWorkspaceSchema(
        accessToken,
        activeWorkspace.id,
        {
          eventName: eventName.trim(),
          samplePayload: parsedSample.data,
          jsonSchema: parsedJsonSchema.data,
          validationMode,
        },
        isDemoMode
      );
      toast.success(`Saved schema "${saved.eventName}"`, {
        description: `Validation mode: ${saved.validationMode}`,
      });
      setSelectedId(saved.id);
      setReloadTick((t) => t + 1);
    } catch (err) {
      const normalized = normalizeProblemError(err, "/v1/schemas");
      setApiError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteCurrentSchema() {
    if (!activeWorkspace || !selectedId || selectedId === "__new__") return;
    setIsDeleting(true);
    setApiError(null);
    try {
      await deleteWorkspaceSchema(
        accessToken,
        activeWorkspace.id,
        selectedId,
        isDemoMode
      );
      toast.success(`Deleted schema "${eventName}"`);
      setSelectedId(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/schemas/${selectedId}`
      );
      setApiError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-sans text-[16px] font-semibold text-text-primary">
            Event Schemas
          </h2>
          <p className="font-sans text-[12.5px] text-text-muted">
            Draft-07 JSON Schema contracts, sample payload inference, and Ajv
            validation modes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-[7px] border border-[#242429] bg-[#101012] px-2.5 py-1.5 font-mono text-[11px] text-text-secondary sm:inline-flex">
            {schemas.length} contracts registered
          </span>
          <button
            type="button"
            onClick={startNewContract}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-accent-primary px-3.5 font-sans text-[12.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover"
          >
            <Plus className="size-4 stroke-[2.5]" />
            <span>New Schema</span>
          </button>
        </div>
      </div>

      {apiError && (
        <ProblemDetailsBanner
          problem={apiError.problem}
          description={apiError.problem.detail}
          headers={apiError.headers}
          showProblemJson={!apiError.isNetworkError}
        />
      )}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-[12px] border border-[#242429] bg-[#101012] py-16 font-mono text-xs text-text-muted">
          <Loader2 className="size-4 animate-spin text-accent-primary" />
          <span>Loading schema contracts…</span>
        </div>
      ) : schemas.length === 0 && selectedId !== "__new__" ? (
        <EmptyStateCard
          icon={Braces}
          title="No event schemas registered"
          description="Paste a sample JSON payload to automatically infer a Draft-07 JSON Schema and dot-path template variables."
          actionLabel="Create First Schema"
          actionIcon={WandSparkles}
          onAction={startNewContract}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Left Panel: Registered Contracts List */}
          <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]">
            <div className="flex items-center justify-between border-b border-[#242429] px-4 py-3">
              <span className="font-sans text-[13px] font-semibold text-text-primary">
                Registered contracts
              </span>
              <button
                type="button"
                onClick={startNewContract}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#242429] bg-[#18181B] px-2 py-1 font-sans text-[11px] font-medium text-accent-primary hover:border-accent-primary/50"
              >
                <Plus className="size-3" />
                <span>New</span>
              </button>
            </div>

            <div className="divide-y divide-[#242429]">
              {selectedId === "__new__" && (
                <div className="flex flex-col gap-1.5 bg-[#18181B] px-4 py-3 ring-1 ring-inset ring-accent-primary/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-xs font-medium text-accent-primary">
                      {eventName || "untitled.event"}
                    </span>
                    <StatusBadge status={validationMode} size="sm" />
                  </div>
                  <span className="font-mono text-[10.5px] text-text-muted">
                    unsaved draft · {variables.length} variables
                  </span>
                </div>
              )}

              {schemas.map((item) => {
                const isSelected = selectedId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applySchemaToEditor(item)}
                    className={cn(
                      "flex w-full flex-col gap-2 px-4 py-3 text-left transition-colors",
                      isSelected
                        ? "bg-[#18181B] ring-1 ring-inset ring-accent-primary/50"
                        : "hover:bg-[#18181B]/50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[12.5px] text-text-primary">
                        {item.eventName}
                      </span>
                      <StatusBadge status={item.validationMode} size="sm" />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {item.variables.slice(0, 4).map((v) => (
                        <span
                          key={v}
                          className="rounded-[4px] border border-[#242429] bg-[#09090B] px-1.5 py-px font-mono text-[9.5px] text-text-muted"
                        >
                          {v}
                        </span>
                      ))}
                      {item.variables.length > 4 && (
                        <span className="font-mono text-[9.5px] text-text-muted">
                          +{item.variables.length - 4}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-auto flex items-center justify-between border-t border-[#242429] bg-[#18181B]/70 px-4 py-2.5 font-mono text-[10px] text-text-muted">
              <span>Modes apply at ingestion</span>
              <span className="rounded border border-[#242429] bg-[#101012] px-1.5 py-0.5 text-text-secondary">
                Ajv Draft-07
              </span>
            </div>
          </div>

          {/* Right Panel: Interactive Schema Editor & Inferrer */}
          <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]">
            {/* Editor Toolbar */}
            <div className="flex flex-col gap-3.5 border-b border-[#242429] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex min-w-[200px] flex-1 items-center gap-2">
                  <Braces className="size-4 shrink-0 text-accent-primary" />
                  <input
                    type="text"
                    aria-label="Schema event name"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="order.paid"
                    className="h-9 w-full max-w-[280px] rounded-[7px] border border-[#242429] bg-[#18181B] px-3 font-mono text-[13px] font-medium text-text-primary focus:border-accent-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isInferring}
                    onClick={() => void handleInferFromSample()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-sans text-xs font-semibold text-text-primary transition-colors hover:border-accent-primary/50 disabled:opacity-50"
                  >
                    {isInferring ? (
                      <Loader2 className="size-3.5 animate-spin text-accent-primary" />
                    ) : (
                      <WandSparkles className="size-3.5 text-accent-primary" />
                    )}
                    <span>Infer Schema from Sample</span>
                  </button>

                  {selectedId && selectedId !== "__new__" && (
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => void handleDeleteCurrentSchema()}
                      aria-label="Delete schema"
                      className="inline-flex size-9 items-center justify-center rounded-[8px] border border-[#242429] bg-[#18181B] text-text-muted transition-colors hover:border-state-error-border hover:text-dot-err disabled:opacity-50"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleSaveSchema()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-accent-primary px-3.5 font-sans text-xs font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover disabled:opacity-50"
                  >
                    {isSaving ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Save className="size-3.5" />
                    )}
                    <span>Save Schema</span>
                  </button>
                </div>
              </div>

              {/* Validation Mode Segmented Switcher */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="font-sans text-xs font-medium text-text-secondary">
                    Validation mode
                  </span>
                  <div
                    role="group"
                    aria-label="Schema validation mode"
                    className="inline-flex rounded-[8px] border border-[#242429] bg-[#18181B] p-0.5"
                  >
                    {VALIDATION_MODES.map((mode) => {
                      const active = validationMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setValidationMode(mode)}
                          className={cn(
                            "rounded-[6px] px-2.5 py-1 font-mono text-[11px] transition-colors",
                            active
                              ? mode === "STRICT"
                                ? "bg-state-error-bg font-semibold text-state-error"
                                : mode === "WARN"
                                  ? "bg-state-warn-bg font-semibold text-accent-primary"
                                  : "bg-[#101012] font-semibold text-text-primary"
                              : "text-text-muted hover:text-text-primary"
                          )}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <span className="font-sans text-[11.5px] text-text-muted">
                  {VALIDATION_HINTS[validationMode]}
                </span>
              </div>
            </div>

            {/* Editors + Extracted Dot-Path Variables */}
            <div className="grid grid-cols-1 gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_280px]">
              <div className="flex flex-col gap-4">
                {/* Sample JSON Payload Input */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="schema-sample-json"
                      className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase"
                    >
                      Sample Payload (JSON)
                    </label>
                    <span
                      className={cn(
                        "font-mono text-[10.5px]",
                        parsedSample.ok
                          ? "text-state-success"
                          : "text-state-error"
                      )}
                    >
                      {parsedSample.ok ? "Valid sample JSON" : parsedSample.error}
                    </span>
                  </div>
                  <textarea
                    id="schema-sample-json"
                    rows={6}
                    spellCheck={false}
                    value={sampleText}
                    onChange={(e) => setSampleText(e.target.value)}
                    className={cn(
                      "w-full rounded-[8px] border bg-[#18181B] p-3 font-mono text-xs leading-[1.55] text-text-primary focus:outline-none",
                      parsedSample.ok
                        ? "border-[#242429] focus:border-accent-primary"
                        : "border-state-error"
                    )}
                  />
                </div>

                {/* Draft-07 JSON Schema Editor */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="schema-draft07-json"
                      className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase"
                    >
                      JSON Schema · Draft-07
                    </label>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 font-mono text-[10.5px]",
                        parsedJsonSchema.ok
                          ? "text-state-success"
                          : "text-state-error"
                      )}
                    >
                      {parsedJsonSchema.ok && (
                        <CheckCircle2 className="size-3" />
                      )}
                      {parsedJsonSchema.ok
                        ? "Ajv-ready contract"
                        : parsedJsonSchema.error}
                    </span>
                  </div>
                  <textarea
                    id="schema-draft07-json"
                    rows={11}
                    spellCheck={false}
                    value={schemaText}
                    onChange={(e) => setSchemaText(e.target.value)}
                    className={cn(
                      "w-full rounded-[8px] border bg-[#18181B] p-3 font-mono text-xs leading-[1.55] text-text-primary focus:outline-none",
                      parsedJsonSchema.ok
                        ? "border-[#242429] focus:border-accent-primary"
                        : "border-state-error"
                    )}
                  />
                </div>
              </div>

              {/* Extracted Dot-Path Variables Column */}
              <div className="flex flex-col gap-3">
                <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
                  Extracted Dot-Path Variables ({variableDetails.length})
                </span>

                <div className="flex flex-col divide-y divide-[#242429] rounded-[9px] border border-[#242429] bg-[#18181B]">
                  {variableDetails.length === 0 ? (
                    <span className="p-3 font-sans text-xs text-text-muted">
                      Click &ldquo;Infer Schema from Sample&rdquo; to extract
                      nested template variables.
                    </span>
                  ) : (
                    variableDetails.map((v) => (
                      <div
                        key={v.path}
                        className="flex items-center justify-between gap-2 px-3 py-2 font-mono text-[11px]"
                      >
                        <span className="truncate text-accent-agent">
                          payload.{v.path}
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-[10px] text-text-muted">
                            {v.type}
                          </span>
                          <span
                            className={cn(
                              "rounded px-1.5 py-px text-[9.5px]",
                              v.required
                                ? "bg-state-warn-bg text-accent-primary"
                                : "bg-[#101012] text-text-muted"
                            )}
                          >
                            {v.required ? "req" : "opt"}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-[9px] border border-[#242429] bg-[#18181B]/60 p-3">
                  <p className="font-sans text-xs font-semibold text-text-primary">
                    Available in templates & MCP
                  </p>
                  <p className="mt-1 font-sans text-[11.5px] leading-[1.5] text-text-muted">
                    Reference{" "}
                    <code className="font-mono text-[10.5px] text-text-secondary">
                      {"{{variable}}"}
                    </code>{" "}
                    in Handlebars templates or inspect contracts via{" "}
                    <code className="font-mono text-[10.5px] text-accent-agent">
                      kestrelmq://schemas
                    </code>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
