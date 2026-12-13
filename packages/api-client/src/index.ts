import {
  DEFAULT_SDK_TIMEOUT_MS,
  KestrelApiError,
  KestrelClient,
  KestrelTimeoutError,
  type AnalyticsSummaryResponse,
  type AnalyticsWindow,
  type CancelDeliveryResponse,
  type DeliveryAttemptAuditItem,
  type DeliveryDetailResponse,
  type DeliveryListItem,
  type DeliveryStatus,
  type IngestedDeliverySummary,
  type IntegrationChannel,
  type IntegrationProvider,
  type ListDeliveriesParams,
  type PaginatedDeliveriesResponse,
  type ProblemDetailsPayload as SdkProblemDetailsPayload,
  type ReplayDeliveryResponse,
  type SendEventInput,
  type SendEventResponse,
} from "@kestrelmq/sdk";
import {
  cloudApiUrl,
  coreApiUrl,
  isCloudMode,
  isCloudAvailable,
} from "./deployment";
import {
  cacheCoreToken,
  clearCloudSessionState,
  getCachedCoreRole,
  getCachedCoreToken,
  getCloudToken,
  getCloudWorkspaceId,
  invalidateCoreToken,
  markWorkspaceSuspended,
  registerCloudWorkspaceIds,
  setCloudToken,
  singleFlightExchange,
} from "./cloud-state";

export * from "./deployment";
export {
  clearWorkspaceSuspended,
  getSuspendedWorkspacesSnapshot,
  invalidateCoreToken,
  subscribeSuspendedWorkspaces,
} from "./cloud-state";
export interface BannerProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  errors?: readonly string[];
}

export interface RateLimitHeaders {
  limit?: number | string;
  remaining?: number | string;
  reset?: number | string;
  retryAfter?: number | string;
}

export { DEFAULT_SDK_TIMEOUT_MS, KestrelApiError, KestrelTimeoutError };

export { KestrelClient };

export type {
  AnalyticsSummaryResponse,
  AnalyticsWindow,
  CancelDeliveryResponse,
  DeliveryAttemptAuditItem,
  DeliveryDetailResponse,
  DeliveryListItem,
  DeliveryStatus,
  ListDeliveriesParams,
  PaginatedDeliveriesResponse,
  IngestedDeliverySummary,
  IntegrationChannel,
  IntegrationProvider,
  ReplayDeliveryResponse,
  SdkProblemDetailsPayload,
  SendEventInput,
  SendEventResponse,
};

/** Core API base URL (alias of `coreApiUrl`). */
export const KESTREL_API_URL = coreApiUrl;

/**
 * Browser and server requests go directly to `KESTREL_API_URL` with
 * `credentials: "include"` so the `kmq_access` / `kmq_refresh` cookies live on
 * the API origin and are shared by every first-party app (web + dashboard).
 * A same-origin BFF proxy would scope them to the dashboard host only.
 */
export function getRuntimeBaseUrl(): string {
  return KESTREL_API_URL;
}

export function getApiV1BaseUrl(baseUrl?: string): string {
  const effective = baseUrl ?? getRuntimeBaseUrl();
  const stripped = effective.trim().replace(/\/+$/, "");
  return stripped.endsWith("/v1") ? stripped : `${stripped}/v1`;
}

export type WorkspaceRole = "OWNER" | "ADMIN" | "VIEWER";
/** Selectable workspace plans. */
export type WorkspacePlan = "FREE" | "PRO";
/**
 * Plan strings the API may return. `ENTERPRISE` is a retired tier that legacy
 * payloads can still carry; treat it as `PRO` via `resolveWorkspacePlan()`.
 */
export type ApiWorkspacePlan = WorkspacePlan | "ENTERPRISE";

export function resolveWorkspacePlan(
  plan: string | null | undefined
): WorkspacePlan {
  return plan === "PRO" || plan === "ENTERPRISE" ? "PRO" : "FREE";
}
export type SchemaValidationMode = "DISABLED" | "WARN" | "STRICT";
export type InboundProviderType =
  | "STRIPE"
  | "SHOPIFY"
  | "GITHUB"
  | "CUSTOM_HMAC"
  | "NONE";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  /** ISO timestamp once the email is verified; `null` while unverified (cloud mode). */
  emailVerifiedAt?: string | null;
}

/** Auth responses set HttpOnly cookies; the body carries only the user. */
export interface AuthTokenResponse {
  user: AuthUser;
  expiresIn?: number;
}

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  turnstileToken?: string;
}

export interface LoginInput {
  email: string;
  password: string;
  turnstileToken?: string;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  plan: ApiWorkspacePlan;
  role: WorkspaceRole;
  webhookSigningSecret?: string;
  /** Cloud mode only: the Cloud control-plane workspace id (`id` is the Core workspace id). */
  cloudWorkspaceId?: string;
  /** `cloud` = plan is managed by Cloud Billing; `self-hosted` = operator-managed. */
  billingMode?: BillingMode;
  /** When `false`, the plan cannot be switched from the dashboard. */
  canSelfManagePlan?: boolean;
  monthlyDeliveries?: number;
  /** Deliveries consumed in the current UTC month. */
  monthlyDeliveriesUsed?: number;
  /** Current monthly delivery quota state. */
  quotaState?: QuotaState;
  /** Deliveries beyond the included monthly quota (metered on `PRO`). */
  overageCount?: number;
  retentionDays?: number;
  rateLimitPerMinute?: number;
  createdAt: string;
  updatedAt: string;
}

export type BillingMode = "self-hosted" | "cloud";

/**
 * Monthly delivery quota state reported by the backend usage endpoint.
 * - `WARNING`: 80%+ of the included monthly deliveries used.
 * - `OVERAGE`: `PRO` passed 500,000 deliveries; extra ones are metered.
 * - `EXCEEDED`: `FREE` reached 10,000 deliveries; ingestion is paused until
 *   the next UTC month reset or an upgrade to `PRO`.
 */
export type QuotaState =
  | "OK"
  | "WARNING"
  | "EXCEEDED"
  | "OVERAGE"
  | "UNLIMITED";

/** Payload of `GET /v1/workspaces/:id`. */
export type WorkspaceDetails = WorkspaceSummary & {
  billingMode: BillingMode;
  canSelfManagePlan: boolean;
  monthlyDeliveries: number;
  retentionDays: number;
  rateLimitPerMinute: number;
};

export interface CreateWorkspaceInput {
  name: string;
  slug?: string;
}

export interface UpdateWorkspaceInput {
  name?: string;
  alertWebhookUrl?: string | null;
  dlqAlertsEnabled?: boolean;
}

// ---------------------------------------------------------------------------
// Outbound Integrations & Provider Credentials (provider-credentials.schema.ts)
// ---------------------------------------------------------------------------

export interface CustomWebhookCredentials {
  url: string;
  headers?: Record<string, string>;
  signingSecret?: string;
}

export interface MailgunCredentials {
  apiKey: string;
  domain: string;
  from: string;
  region?: "US" | "EU";
  baseUrl?: string;
}

export interface TelegramBotCredentials {
  botToken: string;
  defaultChatId?: string;
  baseUrl?: string;
}

export type CreateIntegrationInput =
  | {
      name: string;
      channel: "WEBHOOK";
      provider: "CUSTOM_WEBHOOK";
      credentials: CustomWebhookCredentials;
      isActive?: boolean;
      maxConcurrency?: number;
    }
  | {
      name: string;
      channel: "EMAIL";
      provider: "MAILGUN";
      credentials: MailgunCredentials;
      isActive?: boolean;
      maxConcurrency?: number;
    }
  | {
      name: string;
      channel: "TELEGRAM";
      provider: "TELEGRAM_BOT";
      credentials: TelegramBotCredentials;
      isActive?: boolean;
      maxConcurrency?: number;
    };

export interface IntegrationItem {
  id: string;
  workspaceId: string;
  name: string;
  channel: IntegrationChannel;
  provider: IntegrationProvider;
  isActive: boolean;
  maxConcurrency?: number | null;
  /** Why the circuit breaker paused this integration (when `isActive` is false) */
  pausedReason?: string | null;
  /** Redacted preview metadata shown in UI */
  targetHint?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestIntegrationResponse {
  ok: boolean;
  integrationId: string;
  provider: IntegrationProvider;
  statusCode: number;
  durationMs: number;
}

// ---------------------------------------------------------------------------
// Templates & Routing Rules
// ---------------------------------------------------------------------------

export interface TemplateItem {
  id: string;
  workspaceId: string;
  name: string;
  subjectTemplate: string | null;
  bodyTemplate: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTemplateInput {
  name: string;
  subjectTemplate?: string;
  bodyTemplate: string;
}

export interface RoutingRuleItem {
  id: string;
  workspaceId: string;
  eventName: string;
  integrationId: string;
  integrationName?: string;
  channel?: IntegrationChannel;
  templateId: string | null;
  templateName?: string | null;
  targetOverride: string | null;
  condition?: Record<string, unknown> | null;
  payloadTransform?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateRoutingRuleInput {
  eventName: string;
  integrationId: string;
  templateId?: string | null;
  targetOverride?: string | null;
  condition?: Record<string, unknown> | null;
  payloadTransform?: string | null;
  isActive?: boolean;
}

export interface UpdateRoutingRuleInput {
  eventName?: string;
  integrationId?: string;
  templateId?: string | null;
  targetOverride?: string | null;
  condition?: Record<string, unknown> | null;
  payloadTransform?: string | null;
  isActive?: boolean;
}

// ---------------------------------------------------------------------------
// Event Schemas
// ---------------------------------------------------------------------------

export interface EventSchemaItem {
  id: string;
  workspaceId: string;
  eventName: string;
  description?: string;
  samplePayload: Record<string, unknown>;
  jsonSchema: Record<string, unknown>;
  variables: string[];
  validationMode: SchemaValidationMode;
  createdAt: string;
  updatedAt: string;
}

export interface InferSchemaResponse {
  jsonSchema: Record<string, unknown>;
  variables: string[];
}

export interface UpsertSchemaInput {
  eventName: string;
  samplePayload?: Record<string, unknown>;
  jsonSchema?: Record<string, unknown>;
  validationMode?: SchemaValidationMode;
}

export interface UpdateSchemaInput {
  samplePayload?: Record<string, unknown>;
  jsonSchema?: Record<string, unknown>;
  validationMode?: SchemaValidationMode;
}

// ---------------------------------------------------------------------------
// Inbound Gateways, API Keys & Workspace Members
// ---------------------------------------------------------------------------

export interface InboundSourceItem {
  id: string;
  workspaceId: string;
  name: string;
  sourceSlug: string;
  providerType: InboundProviderType;
  targetUrl: string;
  maxRatePerSec: number;
  isPaused: boolean;
  hasSigningSecret: boolean;
  bufferedCount?: number;
  events24h?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInboundSourceInput {
  name: string;
  sourceSlug?: string;
  providerType: InboundProviderType;
  signingSecret?: string;
  targetUrl: string;
  maxRatePerSec?: number;
}

export interface ResumeInboundSourceResponse {
  source: InboundSourceItem;
  resumedDeliveriesCount: number;
}

export interface ApiKeyItem {
  id: string;
  workspaceId: string;
  name: string;
  keyPrefix?: string;
  lastUsedAt?: string | null;
  revokedAt?: string | null;
  createdAt: string;
}

export interface CreatedApiKeyResponse {
  id: string;
  workspaceId: string;
  name: string;
  apiKey: string;
  createdAt: string;
}

export interface RotatedWebhookSecretResponse {
  id: string;
  webhookSigningSecret: string;
  updatedAt: string;
}

export interface WorkspaceMemberItem {
  id: string;
  userId: string;
  workspaceId: string;
  email: string;
  fullName: string;
  role: WorkspaceRole;
  lastActiveLabel?: string;
  createdAt: string;
}

export interface InviteWorkspaceMemberInput {
  email: string;
  role: WorkspaceRole;
}

export const PLAN_RATE_LIMIT_LABELS: Record<WorkspacePlan, string> = {
  FREE: "60 req/60s",
  PRO: "3,000 req/60s",
};

export const PLAN_SPECIFICATIONS: Record<
  WorkspacePlan,
  {
    rateLimitPerMin: number;
    retentionDays: number;
    priceLabel: string;
    description: string;
  }
> = {
  FREE: {
    rateLimitPerMin: 60,
    retentionDays: 7,
    priceLabel: "$0 / month",
    description: "60 req/min sliding window · 7-day attempt audit retention",
  },
  PRO: {
    rateLimitPerMin: 3000,
    retentionDays: 30,
    priceLabel: "$39 / month · $29 billed yearly",
    description: "3,000 req/min sliding window · 30-day attempt audit retention",
  },
};

// ---------------------------------------------------------------------------
// Error Normalization (RFC 9457 Problem Details)
// ---------------------------------------------------------------------------

export class KestrelRestError extends Error {
  readonly status: number;
  readonly type: string;
  readonly title: string;
  readonly detail: string;
  readonly instance: string;
  readonly errors: readonly string[];
  readonly headers: RateLimitHeaders;
  /** Stable machine-readable API error code (e.g. `SOLE_OWNER_DEMOTION_FORBIDDEN`). */
  readonly code: string | undefined;

  constructor(init: {
    status: number;
    type: string;
    title: string;
    detail: string;
    instance: string;
    errors?: readonly string[];
    headers?: RateLimitHeaders;
    code?: string;
  }) {
    super(init.detail || `${init.status} ${init.title}`);
    this.code = init.code;
    this.name = "KestrelRestError";
    this.status = init.status;
    this.type = init.type;
    this.title = init.title;
    this.detail = init.detail;
    this.instance = init.instance;
    this.errors = init.errors ?? [];
    this.headers = init.headers ?? {};
  }
}

function extractRateLimitHeaders(headers: Headers): RateLimitHeaders {
  const limit = headers.get("x-ratelimit-limit");
  const remaining = headers.get("x-ratelimit-remaining");
  const reset = headers.get("x-ratelimit-reset");
  const retryAfter = headers.get("retry-after");
  return {
    ...(limit !== null ? { limit } : {}),
    ...(remaining !== null ? { remaining } : {}),
    ...(reset !== null ? { reset } : {}),
    ...(retryAfter !== null ? { retryAfter } : {}),
  };
}

const BACKEND_UNREACHABLE_TYPE =
  "https://errors.kestrelmq.dev/backend-unreachable";

export function isNetworkUnreachableError(error: unknown): boolean {
  if (error instanceof KestrelTimeoutError) {
    return true;
  }
  if (
    error instanceof KestrelRestError &&
    error.type === BACKEND_UNREACHABLE_TYPE
  ) {
    return true;
  }
  if (
    error instanceof KestrelApiError &&
    error.type === BACKEND_UNREACHABLE_TYPE
  ) {
    return true;
  }
  if (error instanceof TypeError) {
    return true;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("failed to fetch") ||
      msg.includes("networkerror") ||
      msg.includes("load failed") ||
      msg.includes("econnrefused") ||
      msg.includes("fetch failed")
    );
  }
  return false;
}

function mergeDetailWithErrors(
  detail: string,
  errors: readonly string[]
): string {
  if (errors.length === 0) return detail;
  const joined = errors.join("; ");
  if (detail.includes(joined) || errors.every((e) => detail.includes(e))) {
    return detail;
  }
  return `${detail} (${joined})`;
}

export interface NormalizedProblemError {
  problem: BannerProblemDetails;
  headers: RateLimitHeaders;
  errors: readonly string[];
  isNetworkError: boolean;
}

export function normalizeProblemError(
  error: unknown,
  fallbackInstance = "/v1"
): NormalizedProblemError {
  if (isNetworkUnreachableError(error)) {
    return {
      problem: {
        type: "https://errors.kestrelmq.dev/service-unavailable",
        title: "Control Plane API Unreachable",
        status: 503,
        detail: `Could not reach NestJS API at ${KESTREL_API_URL}. Start the backend server or continue in Demo Mode.`,
        instance: fallbackInstance,
      },
      headers: {},
      errors: [],
      isNetworkError: true,
    };
  }

  if (error instanceof KestrelRestError) {
    return {
      problem: {
        type: error.type,
        title: error.title,
        status: error.status,
        detail: mergeDetailWithErrors(error.detail, error.errors),
        instance: error.instance,
        errors: error.errors,
      },
      headers: error.headers,
      errors: error.errors,
      isNetworkError: false,
    };
  }

  if (error instanceof KestrelApiError) {
    return {
      problem: {
        type: error.type,
        title: error.title,
        status: error.status,
        detail: mergeDetailWithErrors(error.detail, error.errors),
        instance: error.instance || fallbackInstance,
        errors: error.errors,
      },
      headers: {
        ...(error.retryAfterSec !== null
          ? { retryAfter: error.retryAfterSec }
          : {}),
      },
      errors: error.errors,
      isNetworkError: false,
    };
  }

  if (error instanceof KestrelTimeoutError) {
    return {
      problem: {
        type: "https://errors.kestrelmq.dev/gateway-timeout",
        title: "Request Timeout",
        status: 504,
        detail: `Request timed out after ${error.timeoutMs}ms while connecting to ${KESTREL_API_URL}.`,
        instance: fallbackInstance,
      },
      headers: {},
      errors: [],
      isNetworkError: true,
    };
  }

  if (isNetworkUnreachableError(error)) {
    return {
      problem: {
        type: "https://errors.kestrelmq.dev/service-unavailable",
        title: "Control Plane API Unreachable",
        status: 503,
        detail: `Could not reach NestJS API at ${KESTREL_API_URL}. Start the backend server or continue in Demo Mode.`,
        instance: fallbackInstance,
      },
      headers: {},
      errors: [],
      isNetworkError: true,
    };
  }

  const message =
    error instanceof Error ? error.message : "Unexpected client error occurred.";

  return {
    problem: {
      type: "https://errors.kestrelmq.dev/unexpected-error",
      title: "Request Failed",
      status: 500,
      detail: message,
      instance: fallbackInstance,
    },
    headers: {},
    errors: [],
    isNetworkError: false,
  };
}

interface RestRequestOptions {
  viaDashboard?: boolean;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  path: string;
  body?: unknown;
  workspaceId?: string | null;
  timeoutMs?: number;
  /** Target API: Core (default) or the Cloud control plane (cloud mode only). */
  api?: "core" | "cloud";
  /** Cloud API only: send the Cloud session token (default `true`). */
  authenticated?: boolean;
}

const WORKSPACE_PATH_PATTERN = /^\/workspaces\/([^/?#]+)/;

function resolveCoreWorkspaceId(options: RestRequestOptions): string | null {
  if (options.workspaceId) return options.workspaceId;
  const match = WORKSPACE_PATH_PATTERN.exec(options.path.startsWith("/") ? options.path : `/${options.path}`);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export interface CoreSessionExchange {
  coreAccessToken: string;
  coreWorkspaceId: string;
  role?: CloudMemberRole;
  coreApiUrl?: string;
}

/**
 * Cloud mode: returns a Core JWT scoped to `coreWorkspaceId`, exchanging the active Cloud workspace via
 * `POST {cloudApiUrl}/v1/workspaces/:cloudWorkspaceId/core-session`. Cached in memory; concurrent callers
 * share one exchange. `force` bypasses the cache (used after a Core 401).
 */
export async function getCoreAccessToken(
  coreWorkspaceId: string,
  force = false
): Promise<string> {
  if (!force) {
    const cached = getCachedCoreToken(coreWorkspaceId);
    if (cached) return cached;
  }
  return singleFlightExchange(coreWorkspaceId, async () => {
    const cloudWorkspaceId = getCloudWorkspaceId(coreWorkspaceId);
    if (!cloudWorkspaceId) {
      throw new KestrelRestError({
        status: 401,
        type: "https://errors.kestrelmq.dev/unknown-cloud-workspace",
        title: "Unknown workspace",
        detail: "No Cloud workspace is registered for this Core workspace. Sign in again.",
        instance: `/workspaces/${coreWorkspaceId}`,
      });
    }
    const session = await restRequest<CoreSessionExchange>({
      api: "cloud",
      method: "POST",
      path: `/workspaces/${encodeURIComponent(cloudWorkspaceId)}/core-session`,
    });
    cacheCoreToken(coreWorkspaceId, session.coreAccessToken, session.role);
    return session.coreAccessToken;
  });
}

async function restRequest<T>(options: RestRequestOptions): Promise<T> {
  const isCloudApi = options.api === "cloud";
  if (isCloudMode && !isCloudAvailable && isCloudApi) {
    throw new KestrelRestError({
      status: 503,
      type: "https://errors.kestrelmq.dev/cloud-unavailable",
      title: "Managed Cloud is temporarily unavailable",
      detail: "Infrastructure is being provisioned. Explore Demo Mode or use the 5-minute Self-Hosted setup.",
      instance: `/v1${options.path}`,
    });
  }
  const baseUrl = options.viaDashboard
    ? "/api/v1"
    : isCloudApi ? getApiV1BaseUrl(cloudApiUrl) : getApiV1BaseUrl();
  const normalizedPath = options.path.startsWith("/")
    ? options.path
    : `/${options.path}`;
  const url = `${baseUrl}${normalizedPath}`;
  const coreWorkspaceId =
    isCloudMode && !isCloudApi ? resolveCoreWorkspaceId(options) : null;

  const timeoutMs = options.timeoutMs ?? DEFAULT_SDK_TIMEOUT_MS;

  const send = async (bearer: string | null): Promise<Response> => {
    const headers: Record<string, string> = {
      Accept: "application/json, application/problem+json",
    };
    if (!isCloudApi) {
      // Audit attribution (`triggeredBy`) on events and replays.
      headers["X-KestrelMQ-Client"] = "dashboard";
      if (options.workspaceId) headers["X-Workspace-Id"] = options.workspaceId;
    }
    if (bearer) {
      headers["Authorization"] = `Bearer ${bearer}`;
    }
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, {
        method: options.method ?? "GET",
        headers,
        body:
          options.body !== undefined ? JSON.stringify(options.body) : undefined,
        // Self-hosted: HttpOnly cookies on the Core origin. Cloud mode uses Bearer tokens only.
        credentials: isCloudMode ? "omit" : "include",
        signal: controller.signal,
      });
    } catch (err) {
      if (controller.signal.aborted) {
        throw new KestrelTimeoutError(url, timeoutMs);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  };

  let response: Response;
  if (isCloudApi) {
    const cloudToken = options.authenticated === false ? null : getCloudToken();
    response = await send(cloudToken);
    if (response.status === 401 && cloudToken) {
      // Cloud session expired or revoked (no refresh flow): force a fresh sign-in.
      setCloudToken(null);
    }
  } else if (coreWorkspaceId) {
    response = await send(await getCoreAccessToken(coreWorkspaceId));
    if (response.status === 401) {
      invalidateCoreToken(coreWorkspaceId);
      response = await send(await getCoreAccessToken(coreWorkspaceId, true));
    }
    if (response.status === 402) {
      markWorkspaceSuspended(coreWorkspaceId);
    }
  } else {
    response = await send(null);
  }

  if (!response.ok) {
    const rateHeaders = extractRateLimitHeaders(response.headers);
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = (await response.json()) as Record<string, unknown>;
    } catch {
      parsed = null;
    }

    const status =
      typeof parsed?.status === "number" ? parsed.status : response.status;
    const type =
      typeof parsed?.type === "string"
        ? parsed.type
        : `https://errors.kestrelmq.dev/http-${response.status}`;
    const title =
      typeof parsed?.title === "string"
        ? parsed.title
        : response.statusText || "Request Error";
    const rawDetail =
      typeof parsed?.detail === "string"
        ? parsed.detail
        : typeof parsed?.message === "string"
          ? parsed.message
          : Array.isArray(parsed?.message)
            ? parsed.message.join("; ")
            : `HTTP ${response.status} returned from ${normalizedPath}.`;
    const instance =
      typeof parsed?.instance === "string"
        ? parsed.instance
        : `/v1${normalizedPath}`;
    const errors = Array.isArray(parsed?.errors)
      ? parsed.errors.filter((item): item is string => typeof item === "string")
      : [];

    throw new KestrelRestError({
      status,
      type,
      title,
      detail: rawDetail,
      instance,
      errors,
      headers: rateHeaders,
      ...(typeof parsed?.code === "string" ? { code: parsed.code } : {}),
    });
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

// ---------------------------------------------------------------------------
// Auth & Workspace Core REST Endpoints
// ---------------------------------------------------------------------------

export async function checkBackendHealth(timeoutMs = 1800): Promise<boolean> {
  try {
    await restRequest<{ status?: string }>({
      method: "GET",
      path: "/health",
      timeoutMs,
    });
    return true;
  } catch (err) {
    if (isNetworkUnreachableError(err)) {
      return false;
    }
    return true;
  }
}

export async function registerAccount(
  input: RegisterInput
): Promise<AuthTokenResponse> {
  return restRequest<AuthTokenResponse>({
    method: "POST",
    path: "/auth/register",
    body: {
      email: input.email.trim(),
      password: input.password,
      fullName: input.fullName.trim(),
      ...(input.turnstileToken ? { turnstileToken: input.turnstileToken } : {}),
    },
  });
}

export async function loginAccount(
  input: LoginInput
): Promise<AuthTokenResponse> {
  return restRequest<AuthTokenResponse>({
    method: "POST",
    path: "/auth/login",
    body: {
      email: input.email.trim(),
      password: input.password,
      ...(input.turnstileToken ? { turnstileToken: input.turnstileToken } : {}),
    },
  });
}

/** Rotates the `kmq_access` / `kmq_refresh` cookies. No token material in JS. */
export async function refreshSession(): Promise<void> {
  await restRequest<unknown>({ method: "POST", path: "/auth/refresh" });
}

/** Cookie-authenticated profile of the current session. */
export async function fetchCurrentUser(): Promise<AuthUser> {
  return restRequest<AuthUser>({ method: "GET", path: "/auth/me" });
}

export async function logoutSession(): Promise<void> {
  await restRequest<void>({ method: "POST", path: "/auth/logout" });
}

// ---------------------------------------------------------------------------
// Cloud control plane (cloud mode only): auth, workspaces and billing
// ---------------------------------------------------------------------------

export type CloudMemberRole = "OWNER" | "ADMIN" | "MEMBER";
export type CloudBillingInterval = "MONTHLY" | "YEARLY";

export const CLOUD_FREE_INCLUDED_DELIVERIES = 10_000;
export const CLOUD_PRO_INCLUDED_DELIVERIES = 500_000;

/** Workspace row returned by Cloud `/v1/auth/*`. */
export interface CloudWorkspaceDto {
  id: string;
  coreWorkspaceId: string;
  name: string;
  plan: WorkspacePlan;
  role?: CloudMemberRole;
  includedMonthlyDeliveries: number;
  currentMonthDeliveries: number;
  isSuspended: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CloudUserDto {
  id: string;
  email: string;
  createdAt?: string;
}

export interface CloudSession {
  user: AuthUser;
  workspaces: WorkspaceSummary[];
}

export interface CloudBillingState {
  plan: WorkspacePlan;
  billingInterval: CloudBillingInterval;
  includedMonthlyDeliveries: number;
  currentMonthDeliveries: number;
  overageDeliveries: number;
  estimatedOverageUsd: number;
  isSuspended: boolean;
  subscriptionStatus: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

function mapCloudUser(user: CloudUserDto): AuthUser {
  return {
    id: user.id,
    email: user.email,
    // Cloud accounts have no display name; derive one from the email local part.
    fullName: user.email.split("@")[0] ?? user.email,
    createdAt: user.createdAt ?? new Date().toISOString(),
  };
}

function cloudQuotaState(ws: CloudWorkspaceDto): QuotaState {
  const { plan, currentMonthDeliveries: used, includedMonthlyDeliveries: included } = ws;
  if (plan === "PRO") {
    if (used > included) return "OVERAGE";
  } else if (used >= included || ws.isSuspended) {
    return "EXCEEDED";
  }
  return included > 0 && used / included >= 0.8 ? "WARNING" : "OK";
}

export function mapCloudRoleToWorkspaceRole(
  role: CloudMemberRole | null | undefined
): WorkspaceRole {
  if (role === "OWNER") return "OWNER";
  if (role === "ADMIN") return "ADMIN";
  return "VIEWER";
}

/** Maps a Cloud workspace onto the dashboard model (`id` = Core workspace id). */
export function mapCloudWorkspace(ws: CloudWorkspaceDto): WorkspaceSummary {
  const plan = resolveWorkspacePlan(ws.plan);
  const spec = PLAN_SPECIFICATIONS[plan];
  return {
    id: ws.coreWorkspaceId,
    cloudWorkspaceId: ws.id,
    name: ws.name,
    slug: slugifyWorkspaceName(ws.name) || ws.coreWorkspaceId,
    plan,
    role: mapCloudRoleToWorkspaceRole(ws.role),
    billingMode: "cloud",
    canSelfManagePlan: false,
    monthlyDeliveries: ws.includedMonthlyDeliveries,
    monthlyDeliveriesUsed: ws.currentMonthDeliveries,
    quotaState: cloudQuotaState(ws),
    ...(plan === "PRO"
      ? {
          overageCount: Math.max(
            0,
            ws.currentMonthDeliveries - ws.includedMonthlyDeliveries
          ),
        }
      : {}),
    retentionDays: spec.retentionDays,
    rateLimitPerMinute: spec.rateLimitPerMin,
    createdAt: ws.createdAt,
    updatedAt: ws.updatedAt,
  };
}

function applyCloudSession(
  user: CloudUserDto,
  workspaces: CloudWorkspaceDto[]
): CloudSession {
  registerCloudWorkspaceIds(
    workspaces.map((w) => ({
      coreWorkspaceId: w.coreWorkspaceId,
      cloudWorkspaceId: w.id,
    }))
  );
  return { user: mapCloudUser(user), workspaces: workspaces.map(mapCloudWorkspace) };
}

export async function cloudLogin(input: LoginInput): Promise<CloudSession> {
  const res = await restRequest<{
    accessToken: string;
    user: CloudUserDto;
    workspaces: CloudWorkspaceDto[];
  }>({
    api: "cloud",
    authenticated: false,
    method: "POST",
    path: "/auth/login",
    // Cloud login rejects unknown fields; Turnstile is registration-only.
    body: { email: input.email.trim(), password: input.password },
  });
  setCloudToken(res.accessToken);
  return applyCloudSession(res.user, res.workspaces);
}

export async function cloudRegister(input: RegisterInput): Promise<CloudSession> {
  const res = await restRequest<{
    accessToken: string;
    user: CloudUserDto;
    workspace: CloudWorkspaceDto;
  }>({
    api: "cloud",
    authenticated: false,
    method: "POST",
    path: "/auth/register",
    body: {
      email: input.email.trim(),
      password: input.password,
      ...(input.turnstileToken ? { turnstileToken: input.turnstileToken } : {}),
    },
  });
  setCloudToken(res.accessToken);
  return applyCloudSession(res.user, [{ ...res.workspace, role: "OWNER" }]);
}

/** `GET /v1/auth/me` on Cloud; resolves the stored Cloud session into user + workspaces. */
export async function fetchCloudSession(): Promise<CloudSession> {
  const res = await restRequest<{
    user: CloudUserDto;
    workspaces: CloudWorkspaceDto[];
  }>({ api: "cloud", method: "GET", path: "/auth/me" });
  return applyCloudSession(res.user, res.workspaces);
}

export function hasCloudSessionToken(): boolean {
  return getCloudToken() !== null;
}

export function cloudLogout(): void {
  clearCloudSessionState();
}

export async function fetchCloudBilling(
  cloudWorkspaceId: string
): Promise<CloudBillingState> {
  return restRequest<CloudBillingState>({
    api: "cloud",
    method: "GET",
    path: `/workspaces/${encodeURIComponent(cloudWorkspaceId)}/billing`,
  });
}

export async function createCloudCheckout(
  cloudWorkspaceId: string,
  interval: CloudBillingInterval
): Promise<{ url: string }> {
  return restRequest<{ url: string }>({
    api: "cloud",
    method: "POST",
    path: `/workspaces/${encodeURIComponent(cloudWorkspaceId)}/billing/checkout`,
    body: { interval },
  });
}

export async function createCloudPortal(
  cloudWorkspaceId: string
): Promise<{ url: string }> {
  return restRequest<{ url: string }>({
    api: "cloud",
    method: "POST",
    path: `/workspaces/${encodeURIComponent(cloudWorkspaceId)}/billing/portal`,
  });
}

export function slugifyWorkspaceName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

const LIVE_WORKSPACES_STORAGE_PREFIX = "kmq.live_workspaces.";
const LIVE_API_KEYS_STORAGE_PREFIX = "kmq.live_api_keys.";

function readStorageJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorageJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPersistedLiveWorkspaces(userId: string): WorkspaceSummary[] {
  if (!userId) return [];
  const stored = readStorageJson<WorkspaceSummary[]>(
    `${LIVE_WORKSPACES_STORAGE_PREFIX}${userId}`,
    []
  );
  return Array.isArray(stored) ? stored : [];
}

export function savePersistedLiveWorkspaces(
  userId: string,
  workspaces: WorkspaceSummary[]
): void {
  if (!userId) return;
  writeStorageJson(`${LIVE_WORKSPACES_STORAGE_PREFIX}${userId}`, workspaces);
}

function patchPersistedLiveWorkspaceEverywhere(
  workspaceId: string,
  patch: Partial<WorkspaceSummary>
): void {
  if (typeof window === "undefined") return;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const storageKey = window.localStorage.key(i);
      if (storageKey && storageKey.startsWith(LIVE_WORKSPACES_STORAGE_PREFIX)) {
        const list = readStorageJson<WorkspaceSummary[]>(storageKey, []);
        if (Array.isArray(list) && list.some((ws) => ws.id === workspaceId)) {
          writeStorageJson(
            storageKey,
            list.map((ws) => (ws.id === workspaceId ? { ...ws, ...patch } : ws))
          );
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function formatMaskedKeyPrefix(fullKey: string): string {
  if (fullKey.startsWith("kmq_live_") && fullKey.length > 20) {
    const suffix = fullKey.slice("kmq_live_".length);
    return `kmq_live_${suffix.slice(0, 4)}••••••••••${suffix.slice(-4)}`;
  }
  return `${fullKey.slice(0, 12)}••••••••`;
}

function getPersistedLiveApiKeys(workspaceId: string): ApiKeyItem[] {
  if (!workspaceId) return [];
  const stored = readStorageJson<ApiKeyItem[]>(
    `${LIVE_API_KEYS_STORAGE_PREFIX}${workspaceId}`,
    []
  );
  return Array.isArray(stored) ? stored : [];
}

function savePersistedLiveApiKeys(
  workspaceId: string,
  keys: ApiKeyItem[]
): void {
  if (!workspaceId) return;
  writeStorageJson(`${LIVE_API_KEYS_STORAGE_PREFIX}${workspaceId}`, keys);
}

function recordMintedLiveApiKey(created: CreatedApiKeyResponse): void {
  const existing = getPersistedLiveApiKeys(created.workspaceId);
  const item: ApiKeyItem = {
    id: created.id,
    workspaceId: created.workspaceId,
    name: created.name,
    keyPrefix: formatMaskedKeyPrefix(created.apiKey),
    lastUsedAt: null,
    revokedAt: null,
    createdAt: created.createdAt,
  };
  savePersistedLiveApiKeys(created.workspaceId, [
    item,
    ...existing.filter((k) => k.id !== created.id),
  ]);
}

export async function listWorkspaces(
  userId?: string | null
): Promise<WorkspaceSummary[]> {
  if (isCloudMode) {
    const rows = await restRequest<CloudWorkspaceDto[]>({ api: "cloud", path: "/workspaces" });
    registerCloudWorkspaceIds(
      rows.map((row) => ({ coreWorkspaceId: row.coreWorkspaceId, cloudWorkspaceId: row.id }))
    );
    return rows.map(mapCloudWorkspace);
  }
  return userId ? getPersistedLiveWorkspaces(userId) : [];
}

export async function createWorkspace(
  input: CreateWorkspaceInput,
  ownerUser?: AuthUser | null
): Promise<WorkspaceSummary> {
  const explicitSlug = input.slug?.trim();
  const created = await restRequest<WorkspaceSummary>({
    method: "POST",
    path: "/workspaces",
    body: {
      name: input.name.trim(),
      ...(explicitSlug && explicitSlug.length >= 2
        ? { slug: slugifyWorkspaceName(explicitSlug) }
        : {}),
    },
  });

  if (ownerUser?.id) {
    const existing = getPersistedLiveWorkspaces(ownerUser.id);
    savePersistedLiveWorkspaces(ownerUser.id, [
      ...existing.filter((ws) => ws.id !== created.id),
      created,
    ]);
  }

  return created;
}

// ---------------------------------------------------------------------------
// Realistic Demo Mode Seed Data & Stateful In-Memory Store
// ---------------------------------------------------------------------------

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function makeHex(length: number): string {
  const alphabet = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export const DEMO_USER: AuthUser = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  email: "ops@example.com",
  fullName: "Ada Lovelace",
  createdAt: "2026-11-01T09:00:00.000Z",
};

export const DEMO_API_KEY =
  "kmq_live_9f3a8d12c40e7b65a192f83c04d5e71b9a2c6f48e103b7d5";

export const INITIAL_DEMO_WORKSPACES: WorkspaceSummary[] = [
  {
    id: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "Demo Store",
    slug: "demo-store",
    plan: "PRO",
    role: "OWNER",
    webhookSigningSecret:
      "whsec_9a8f1c4d2e70b36581c9f0e4a2d7b61359c8e4012f7d6a3b8c51e9042d7f6a1b",
    createdAt: "2026-03-14T10:00:00.000Z",
    updatedAt: "2026-11-28T20:00:00.000Z",
  },
  {
    id: "2b4d8810-31c9-4e72-89a1-90f1bc23d841",
    name: "Staging Env",
    slug: "staging-env",
    plan: "PRO",
    role: "ADMIN",
    webhookSigningSecret:
      "whsec_3b7e20c491d8a56f029c4e18b73d6a5092f1e8c4b6a37d1905e2c8f4a1b6d390",
    createdAt: "2026-06-20T14:30:00.000Z",
    updatedAt: "2026-11-27T18:15:00.000Z",
  },
  {
    id: "f1a904c2-88b3-44d1-a772-19e0c35b6f12",
    name: "Personal Sandbox",
    slug: "personal-sandbox",
    plan: "FREE",
    role: "OWNER",
    webhookSigningSecret:
      "whsec_71d4e9a02c58b36f1490a2e7d5c8b13690f4e2a7c5b8d13906e4a2c7f1b5d823",
    createdAt: "2026-11-15T08:45:00.000Z",
    updatedAt: "2026-11-28T12:00:00.000Z",
  },
];

export const INITIAL_DEMO_INTEGRATIONS: IntegrationItem[] = [
  {
    id: "int_webhook_orders",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "Order Fulfillment Webhook",
    channel: "WEBHOOK",
    provider: "CUSTOM_WEBHOOK",
    isActive: true,
    targetHint: "https://api.example.com/hooks/kestrel",
    createdAt: "2026-10-12T10:15:00.000Z",
    updatedAt: "2026-11-28T19:00:00.000Z",
  },
  {
    id: "int_mailgun_eu",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "Transactional Mailgun EU",
    channel: "EMAIL",
    provider: "MAILGUN",
    isActive: true,
    targetHint: "billing@mg.example.com · EU",
    createdAt: "2026-10-14T11:20:00.000Z",
    updatedAt: "2026-11-26T16:45:00.000Z",
  },
  {
    id: "int_telegram_ops",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "Ops Incident Bot",
    channel: "TELEGRAM",
    provider: "TELEGRAM_BOT",
    isActive: true,
    targetHint: "chat_id: -1001982736450",
    createdAt: "2026-10-18T09:05:00.000Z",
    updatedAt: "2026-11-27T08:30:00.000Z",
  },
  {
    id: "int_webhook_audit",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "Audit Lakehouse Sink",
    channel: "WEBHOOK",
    provider: "CUSTOM_WEBHOOK",
    isActive: true,
    targetHint: "https://hooks.example.com/mq",
    createdAt: "2026-11-02T14:00:00.000Z",
    updatedAt: "2026-11-28T11:10:00.000Z",
  },
];

export const INITIAL_DEMO_TEMPLATES: TemplateItem[] = [
  {
    id: "tpl_order_receipt",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "order-paid-receipt.hbs",
    subjectTemplate: "Order {{orderId}} confirmed (${{amount}})",
    bodyTemplate:
      "<h1>Thanks, {{customer.email}}</h1>\n<p>Order {{orderId}} · ${{amount}} {{currency}}</p>",
    createdAt: "2026-10-15T12:00:00.000Z",
    updatedAt: "2026-11-20T12:00:00.000Z",
  },
  {
    id: "tpl_user_invite",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "workspace-invite.hbs",
    subjectTemplate: "You're invited to join Demo Store ({{role}})",
    bodyTemplate:
      "<p>{{invitedBy}} invited {{email}} with role <strong>{{role}}</strong>.</p>",
    createdAt: "2026-10-16T12:00:00.000Z",
    updatedAt: "2026-11-22T09:00:00.000Z",
  },
  {
    id: "tpl_invoice_alert",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "invoice-dunning-telegram.hbs",
    subjectTemplate: null,
    bodyTemplate:
      "🚨 Invoice {{invoiceId}} failed (${{amountDue}}) — reason: {{reason}}",
    createdAt: "2026-10-19T08:00:00.000Z",
    updatedAt: "2026-11-25T14:30:00.000Z",
  },
];

export const DEMO_EVENT_SCHEMAS: EventSchemaItem[] = [
  {
    id: "sch_01937a10-0001-7000-8000-000000000001",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "order.paid",
    description: "Emitted when checkout payment settles via Stripe or Adyen.",
    samplePayload: {
      orderId: "ord_9001",
      amount: 149.99,
      currency: "USD",
      customer: {
        name: "Ada Lovelace",
        email: "ava@example.com",
      },
    },
    jsonSchema: {
      $schema: "http://json-schema.org/draft-07/schema#",
      type: "object",
      properties: {
        orderId: { type: "string" },
        amount: { type: "number" },
        currency: { type: "string" },
        customer: {
          type: "object",
          properties: {
            name: { type: "string" },
            email: { type: "string", format: "email" },
          },
          required: ["name", "email"],
        },
      },
      required: ["orderId", "amount", "currency", "customer"],
    },
    variables: [
      "amount",
      "currency",
      "customer",
      "customer.email",
      "customer.name",
      "orderId",
    ],
    validationMode: "STRICT",
    createdAt: "2026-11-10T10:00:00.000Z",
    updatedAt: "2026-11-28T19:30:00.000Z",
  },
  {
    id: "sch_01937a10-0004-7000-8000-000000000004",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "order.refunded",
    description: "Full or partial refund processed for settled order.",
    samplePayload: {
      orderId: "ord_9001",
      refundId: "re_3019",
      amount: 49.99,
      reason: "requested_by_customer",
    },
    jsonSchema: {
      $schema: "http://json-schema.org/draft-07/schema#",
      type: "object",
      properties: {
        orderId: { type: "string" },
        refundId: { type: "string" },
        amount: { type: "number" },
        reason: { type: "string" },
      },
      required: ["orderId", "refundId", "amount"],
    },
    variables: ["amount", "orderId", "reason", "refundId"],
    validationMode: "WARN",
    createdAt: "2026-11-16T16:15:00.000Z",
    updatedAt: "2026-11-28T08:25:00.000Z",
  },
  {
    id: "sch_01937a10-0002-7000-8000-000000000002",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "user.invited",
    description: "Workspace RBAC invitation email trigger.",
    samplePayload: {
      inviteId: "inv_4421",
      email: "ada@example.com",
      role: "ADMIN",
      invitedBy: "ops@example.com",
    },
    jsonSchema: {
      $schema: "http://json-schema.org/draft-07/schema#",
      type: "object",
      properties: {
        inviteId: { type: "string" },
        email: { type: "string", format: "email" },
        role: { type: "string" },
        invitedBy: { type: "string" },
      },
      required: ["inviteId", "email", "role"],
    },
    variables: ["email", "inviteId", "invitedBy", "role"],
    validationMode: "WARN",
    createdAt: "2026-11-12T11:20:00.000Z",
    updatedAt: "2026-11-26T15:10:00.000Z",
  },
  {
    id: "sch_01937a10-0003-7000-8000-000000000003",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "invoice.failed",
    description: "Dunning & incident alert when recurring billing fails.",
    samplePayload: {
      invoiceId: "in_88201",
      amountDue: 499.0,
      attemptCount: 3,
      reason: "insufficient_funds",
    },
    jsonSchema: {
      $schema: "http://json-schema.org/draft-07/schema#",
      type: "object",
      properties: {
        invoiceId: { type: "string" },
        amountDue: { type: "number" },
        attemptCount: { type: "number" },
        reason: { type: "string" },
      },
      required: ["invoiceId", "amountDue"],
    },
    variables: ["amountDue", "attemptCount", "invoiceId", "reason"],
    validationMode: "STRICT",
    createdAt: "2026-11-14T09:00:00.000Z",
    updatedAt: "2026-11-27T11:40:00.000Z",
  },
  {
    id: "sch_01937a10-0005-7000-8000-000000000005",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "github.push",
    description: "Inbound GitHub release webhook normalized payload.",
    samplePayload: {
      ref: "refs/heads/main",
      repository: "demo-store/webhook-worker",
      commitSha: "9f3c81a",
    },
    jsonSchema: {
      $schema: "http://json-schema.org/draft-07/schema#",
      type: "object",
      properties: {
        ref: { type: "string" },
        repository: { type: "string" },
        commitSha: { type: "string" },
      },
      required: ["ref", "repository"],
    },
    variables: ["commitSha", "ref", "repository"],
    validationMode: "DISABLED",
    createdAt: "2026-11-19T13:05:00.000Z",
    updatedAt: "2026-11-28T17:00:00.000Z",
  },
];

export const DEMO_ROUTING_RULES: RoutingRuleItem[] = [
  {
    id: "rule_3fa85f64-5717-4562-b3fc-2c963f66afa6",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "order.*",
    integrationId: "int_webhook_orders",
    integrationName: "Order Fulfillment Webhook",
    channel: "WEBHOOK",
    templateId: null,
    templateName: null,
    targetOverride: "https://api.example.com/hooks/kestrel",
    isActive: true,
    createdAt: "2026-11-10T10:15:00.000Z",
  },
  {
    id: "rule_8f14e45f-ceea-467a-9a38-7b2c1d9e04f1",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "order.paid",
    integrationId: "int_mailgun_eu",
    integrationName: "Transactional Mailgun EU",
    channel: "EMAIL",
    templateId: "tpl_order_receipt",
    templateName: "order-paid-receipt.hbs",
    targetOverride: "payload.customer.email",
    isActive: true,
    createdAt: "2026-11-10T10:20:00.000Z",
  },
  {
    id: "rule_c921a87e-11f2-44d9-b012-55a8f31c90e2",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "user.invited",
    integrationId: "int_mailgun_eu",
    integrationName: "Transactional Mailgun EU",
    channel: "EMAIL",
    templateId: "tpl_user_invite",
    templateName: "workspace-invite.hbs",
    targetOverride: "payload.email",
    isActive: true,
    createdAt: "2026-11-12T12:00:00.000Z",
  },
  {
    id: "rule_d710b92a-43e1-48c7-9921-10c9e47f81a3",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "invoice.*",
    integrationId: "int_telegram_ops",
    integrationName: "Ops Incident Bot",
    channel: "TELEGRAM",
    templateId: "tpl_invoice_alert",
    templateName: "invoice-dunning-telegram.hbs",
    targetOverride: "-1001982736450",
    isActive: true,
    createdAt: "2026-11-14T09:30:00.000Z",
  },
  {
    id: "rule_e840c11f-99a0-41b2-8410-99b7d21a60c4",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventName: "*",
    integrationId: "int_webhook_audit",
    integrationName: "Audit Lakehouse Sink",
    channel: "WEBHOOK",
    templateId: null,
    templateName: null,
    targetOverride: "https://hooks.example.com/mq",
    isActive: true,
    createdAt: "2026-11-18T15:00:00.000Z",
  },
];

const INITIAL_DEMO_INBOUND_SOURCES: InboundSourceItem[] = [
  {
    id: "src_stripe_prod",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "Stripe Billing Webhooks",
    sourceSlug: "stripe-prod",
    providerType: "STRIPE",
    targetUrl: "https://api.example.com/internal/webhooks/stripe",
    maxRatePerSec: 10,
    isPaused: false,
    hasSigningSecret: true,
    bufferedCount: 0,
    events24h: 1204,
    createdAt: "2026-10-20T09:00:00.000Z",
    updatedAt: "2026-11-28T20:10:00.000Z",
  },
  {
    id: "src_github_deploys",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "GitHub Release Events",
    sourceSlug: "github-deploys",
    providerType: "GITHUB",
    targetUrl: "https://receiver.example.com/hooks/github",
    maxRatePerSec: 5,
    isPaused: false,
    hasSigningSecret: true,
    bufferedCount: 0,
    events24h: 86,
    createdAt: "2026-10-24T15:30:00.000Z",
    updatedAt: "2026-11-28T18:00:00.000Z",
  },
  {
    id: "src_shopify_orders",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "Shopify Storefront Orders",
    sourceSlug: "shopify-orders",
    providerType: "SHOPIFY",
    targetUrl: "https://erp.example.com/webhooks/shopify",
    maxRatePerSec: 10,
    isPaused: true,
    hasSigningSecret: true,
    bufferedCount: 42,
    events24h: 319,
    createdAt: "2026-11-02T11:00:00.000Z",
    updatedAt: "2026-11-29T09:42:00.000Z",
  },
];

const INITIAL_DEMO_API_KEYS: ApiKeyItem[] = [
  {
    id: "key_a3b8d1b6-0b3b-4b1a-9c1a-1a2b3c4d5e6f",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "Production Checkout Service",
    keyPrefix: "kmq_live_7f3b••••••••••a19c",
    lastUsedAt: new Date(Date.now() - 2 * 60_000).toISOString(),
    revokedAt: null,
    createdAt: "2026-10-15T10:00:00.000Z",
  },
  {
    id: "key_b912e4f0-88a1-47d2-b910-44f2c901e83a",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    name: "Staging CI & MCP Agent",
    keyPrefix: "kmq_live_b082••••••••••47de",
    lastUsedAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    revokedAt: null,
    createdAt: "2026-11-04T14:20:00.000Z",
  },
];

const INITIAL_DEMO_MEMBERS: WorkspaceMemberItem[] = [
  {
    id: "mem_01",
    userId: "usr_dmereiauron",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    email: "ops@example.com",
    fullName: "Ada Lovelace",
    role: "OWNER",
    lastActiveLabel: "online now",
    createdAt: "2026-03-14T10:00:00.000Z",
  },
  {
    id: "mem_02",
    userId: "usr_sre",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    email: "dmereiauron@example.com",
    fullName: "Dmitry Mereiauron",
    role: "ADMIN",
    lastActiveLabel: "2 hours ago",
    createdAt: "2026-05-02T11:30:00.000Z",
  },
  {
    id: "mem_03",
    userId: "usr_grace",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    email: "grace@example.com",
    fullName: "Grace Hopper",
    role: "VIEWER",
    lastActiveLabel: "yesterday",
    createdAt: "2026-08-19T16:15:00.000Z",
  },
  {
    id: "mem_04",
    userId: "usr_cibot",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    email: "ci-observer@example.com",
    fullName: "CI Telemetry Reader",
    role: "VIEWER",
    lastActiveLabel: "4 days ago",
    createdAt: "2026-10-08T09:00:00.000Z",
  },
];

const INITIAL_DEMO_DELIVERIES: DeliveryDetailResponse[] = [
  {
    id: "9bafef5c-41d2-4e07-b8a1-7c2d9e3f1a44",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventId: "01937a80-41d2-7000-8000-000000000001",
    routingRuleId: "rule_3fa85f64-5717-4562-b3fc-2c963f66afa6",
    integrationId: "int_webhook_orders",
    status: "RETRYING",
    attemptCount: 4,
    maxAttempts: 5,
    nextRetryAt: new Date(Date.now() + 18 * 60_000).toISOString(),
    deliveredAt: null,
    createdAt: "2026-11-28T23:20:10.000Z",
    updatedAt: "2026-11-28T23:21:11.284Z",
    event: {
      id: "01937a80-41d2-7000-8000-000000000001",
      eventName: "order.paid",
      direction: "OUTBOUND",
      recipient: { webhookUrl: "https://api.example.com/hooks/kestrel" },
      payload: {
        event: "order.paid",
        orderId: "ord_9001",
        amount: 149.99,
        currency: "USD",
        authorization: "[REDACTED]",
      },
      scheduledFor: null,
      schemaWarnings: null,
      inboundSourceId: null,
      createdAt: "2026-11-28T23:20:10.000Z",
    },
    integration: {
      id: "int_webhook_orders",
      name: "Order Fulfillment Webhook",
      channel: "WEBHOOK",
      provider: "CUSTOM_WEBHOOK",
      isActive: true,
    },
    routingRule: {
      id: "rule_3fa85f64-5717-4562-b3fc-2c963f66afa6",
      eventName: "order.*",
      templateId: null,
      targetOverride: "https://api.example.com/hooks/kestrel",
      isActive: true,
    },
    attempts: [
      {
        id: "att_1",
        deliveryId: "9bafef5c-41d2-4e07-b8a1-7c2d9e3f1a44",
        attemptNumber: 1,
        requestPayload: {
          event: "order.paid",
          orderId: "ord_9001",
          amount: 149.99,
          authorization: "[REDACTED]",
        },
        responseStatus: 503,
        responseBody: '{"error":"service unavailable","upstream":"orders-eu-1"}',
        errorMessage: "HTTP 503 Service Unavailable",
        durationMs: 10004,
        createdAt: "2026-11-28T23:20:20.000Z",
      },
      {
        id: "att_2",
        deliveryId: "9bafef5c-41d2-4e07-b8a1-7c2d9e3f1a44",
        attemptNumber: 2,
        requestPayload: {
          event: "order.paid",
          orderId: "ord_9001",
          amount: 149.99,
          authorization: "[REDACTED]",
        },
        responseStatus: 429,
        responseBody: '{"error":"rate limited","retryAfter":44}',
        errorMessage: "HTTP 429 Too Many Requests",
        durationMs: 312,
        createdAt: "2026-11-28T23:20:31.000Z",
      },
      {
        id: "att_3",
        deliveryId: "9bafef5c-41d2-4e07-b8a1-7c2d9e3f1a44",
        attemptNumber: 3,
        requestPayload: {
          event: "order.paid",
          orderId: "ord_9001",
          amount: 149.99,
          authorization: "[REDACTED]",
        },
        responseStatus: 500,
        responseBody: '{"error":"upstream timeout","trace":"[REDACTED]"}',
        errorMessage: "HTTP 500 Internal Server Error",
        durationMs: 1284,
        createdAt: "2026-11-28T23:21:32.000Z",
      },
      {
        id: "att_4",
        deliveryId: "9bafef5c-41d2-4e07-b8a1-7c2d9e3f1a44",
        attemptNumber: 4,
        requestPayload: {
          event: "order.paid",
          orderId: "ord_9001",
          amount: 149.99,
          authorization: "[REDACTED]",
        },
        responseStatus: 500,
        responseBody: '{"error":"upstream timeout","trace":"[REDACTED]"}',
        errorMessage: "HTTP 500 Internal Server Error",
        durationMs: 1284,
        createdAt: "2026-11-28T23:26:45.000Z",
      },
    ],
  },
  {
    id: "c17d93ea-55b0-42a9-91f0-2e8b4d7c9102",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventId: "01937a80-55b0-7000-8000-000000000002",
    routingRuleId: "rule_3fa85f64-5717-4562-b3fc-2c963f66afa6",
    integrationId: "int_webhook_orders",
    status: "DELIVERED",
    attemptCount: 1,
    maxAttempts: 5,
    nextRetryAt: null,
    deliveredAt: "2026-11-28T23:18:04.010Z",
    createdAt: "2026-11-28T23:18:04.000Z",
    updatedAt: "2026-11-28T23:18:04.010Z",
    event: {
      id: "01937a80-55b0-7000-8000-000000000002",
      eventName: "order.paid",
      direction: "OUTBOUND",
      recipient: { webhookUrl: "https://api.example.com/hooks/kestrel" },
      payload: { orderId: "ord_9000", amount: 89.0, currency: "USD" },
      scheduledFor: null,
      schemaWarnings: null,
      inboundSourceId: null,
      createdAt: "2026-11-28T23:18:04.000Z",
    },
    integration: {
      id: "int_webhook_orders",
      name: "Order Fulfillment Webhook",
      channel: "WEBHOOK",
      provider: "CUSTOM_WEBHOOK",
      isActive: true,
    },
    routingRule: {
      id: "rule_3fa85f64-5717-4562-b3fc-2c963f66afa6",
      eventName: "order.*",
      templateId: null,
      targetOverride: "https://api.example.com/hooks/kestrel",
      isActive: true,
    },
    attempts: [
      {
        id: "att_201",
        deliveryId: "c17d93ea-55b0-42a9-91f0-2e8b4d7c9102",
        attemptNumber: 1,
        requestPayload: { orderId: "ord_9000", amount: 89.0, currency: "USD" },
        responseStatus: 200,
        responseBody: '{"received":true,"orderId":"ord_9000"}',
        errorMessage: null,
        durationMs: 10,
        createdAt: "2026-11-28T23:18:04.010Z",
      },
    ],
  },
  {
    id: "5e2b7d93-01af-4b88-8c23-6f4a1e9d0b33",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventId: "01937a80-01af-7000-8000-000000000003",
    routingRuleId: "rule_c921a87e-11f2-44d9-b012-55a8f31c90e2",
    integrationId: "int_mailgun_eu",
    status: "DELIVERED",
    attemptCount: 1,
    maxAttempts: 5,
    nextRetryAt: null,
    deliveredAt: "2026-11-28T23:12:19.214Z",
    createdAt: "2026-11-28T23:12:19.000Z",
    updatedAt: "2026-11-28T23:12:19.214Z",
    event: {
      id: "01937a80-01af-7000-8000-000000000003",
      eventName: "user.invited",
      direction: "OUTBOUND",
      recipient: { email: "[REDACTED]" },
      payload: {
        inviteId: "inv_4421",
        email: "[REDACTED]",
        role: "ADMIN",
      },
      scheduledFor: null,
      schemaWarnings: null,
      inboundSourceId: null,
      createdAt: "2026-11-28T23:12:19.000Z",
    },
    integration: {
      id: "int_mailgun_eu",
      name: "Transactional Mailgun EU",
      channel: "EMAIL",
      provider: "MAILGUN",
      isActive: true,
    },
    routingRule: {
      id: "rule_c921a87e-11f2-44d9-b012-55a8f31c90e2",
      eventName: "user.invited",
      templateId: "tpl_user_invite",
      targetOverride: "payload.email",
      isActive: true,
    },
    attempts: [
      {
        id: "att_301",
        deliveryId: "5e2b7d93-01af-4b88-8c23-6f4a1e9d0b33",
        attemptNumber: 1,
        requestPayload: {
          to: "[REDACTED]",
          subject: "You're invited to join Demo Store (ADMIN)",
        },
        responseStatus: 200,
        responseBody: '{"id":"<20261128.mg@mg.example.com>","message":"Queued. Thank you."}',
        errorMessage: null,
        durationMs: 214,
        createdAt: "2026-11-28T23:12:19.214Z",
      },
    ],
  },
  {
    id: "a0d9e41b-72cc-4f19-9e04-1b8d3c5a7e91",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventId: "01937a80-72cc-7000-8000-000000000004",
    routingRuleId: "rule_d710b92a-43e1-48c7-9921-10c9e47f81a3",
    integrationId: "int_telegram_ops",
    status: "FAILED",
    attemptCount: 5,
    maxAttempts: 5,
    nextRetryAt: null,
    deliveredAt: null,
    createdAt: "2026-11-28T22:15:00.000Z",
    updatedAt: "2026-11-28T22:15:10.004Z",
    event: {
      id: "01937a80-72cc-7000-8000-000000000004",
      eventName: "invoice.failed",
      direction: "OUTBOUND",
      recipient: { telegramChatId: "884512003" },
      payload: {
        invoiceId: "in_88201",
        amountDue: 499.0,
        reason: "insufficient_funds",
      },
      scheduledFor: null,
      schemaWarnings: null,
      inboundSourceId: null,
      createdAt: "2026-11-28T22:15:00.000Z",
    },
    integration: {
      id: "int_telegram_ops",
      name: "Ops Incident Bot",
      channel: "TELEGRAM",
      provider: "TELEGRAM_BOT",
      isActive: true,
    },
    routingRule: {
      id: "rule_d710b92a-43e1-48c7-9921-10c9e47f81a3",
      eventName: "invoice.*",
      templateId: "tpl_invoice_alert",
      targetOverride: "-1001982736450",
      isActive: true,
    },
    attempts: [
      {
        id: "att_401",
        deliveryId: "a0d9e41b-72cc-4f19-9e04-1b8d3c5a7e91",
        attemptNumber: 1,
        requestPayload: { chat_id: "884512003", text: "Invoice in_88201 failed ($499.00)" },
        responseStatus: 502,
        responseBody: '{"ok":false,"description":"Bad Gateway"}',
        errorMessage: "HTTP 502 Bad Gateway",
        durationMs: 1120,
        createdAt: "2026-11-28T22:15:01.000Z",
      },
      {
        id: "att_402",
        deliveryId: "a0d9e41b-72cc-4f19-9e04-1b8d3c5a7e91",
        attemptNumber: 2,
        requestPayload: { chat_id: "884512003", text: "Invoice in_88201 failed ($499.00)" },
        responseStatus: 504,
        responseBody: '{"ok":false,"description":"Gateway Timeout"}',
        errorMessage: "HTTP 504 Gateway Timeout",
        durationMs: 10002,
        createdAt: "2026-11-28T22:15:21.000Z",
      },
      {
        id: "att_403",
        deliveryId: "a0d9e41b-72cc-4f19-9e04-1b8d3c5a7e91",
        attemptNumber: 3,
        requestPayload: { chat_id: "884512003", text: "Invoice in_88201 failed ($499.00)" },
        responseStatus: 504,
        responseBody: '{"ok":false,"description":"Gateway Timeout"}',
        errorMessage: "HTTP 504 Gateway Timeout",
        durationMs: 10001,
        createdAt: "2026-11-28T22:16:31.000Z",
      },
      {
        id: "att_404",
        deliveryId: "a0d9e41b-72cc-4f19-9e04-1b8d3c5a7e91",
        attemptNumber: 4,
        requestPayload: { chat_id: "884512003", text: "Invoice in_88201 failed ($499.00)" },
        responseStatus: 504,
        responseBody: '{"ok":false,"description":"Gateway Timeout"}',
        errorMessage: "HTTP 504 Gateway Timeout",
        durationMs: 10003,
        createdAt: "2026-11-28T22:21:41.000Z",
      },
      {
        id: "att_405",
        deliveryId: "a0d9e41b-72cc-4f19-9e04-1b8d3c5a7e91",
        attemptNumber: 5,
        requestPayload: { chat_id: "884512003", text: "Invoice in_88201 failed ($499.00)" },
        responseStatus: 504,
        responseBody: '{"ok":false,"description":"Gateway Timeout"}',
        errorMessage: "Exhausted 5 attempts -> deliveries-dlq",
        durationMs: 10004,
        createdAt: "2026-11-28T22:51:45.000Z",
      },
    ],
  },
  {
    id: "3c71aa20-9f18-47d2-8a61-5e0c2b9f4d18",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventId: "01937a80-9f18-7000-8000-000000000005",
    routingRuleId: "rule_e840c11f-99a0-41b2-8410-99b7d21a60c4",
    integrationId: "int_webhook_audit",
    status: "SCHEDULED",
    attemptCount: 0,
    maxAttempts: 5,
    nextRetryAt: null,
    deliveredAt: null,
    createdAt: "2026-11-28T22:10:00.000Z",
    updatedAt: "2026-11-28T22:10:00.000Z",
    event: {
      id: "01937a80-9f18-7000-8000-000000000005",
      eventName: "order.refunded",
      direction: "OUTBOUND",
      recipient: { webhookUrl: "https://hooks.example.com/mq" },
      payload: { orderId: "ord_9001", refundId: "re_3019", amount: 49.99 },
      scheduledFor: new Date(Date.now() + 3600_000).toISOString(),
      schemaWarnings: null,
      inboundSourceId: null,
      createdAt: "2026-11-28T22:10:00.000Z",
    },
    integration: {
      id: "int_webhook_audit",
      name: "Audit Lakehouse Sink",
      channel: "WEBHOOK",
      provider: "CUSTOM_WEBHOOK",
      isActive: true,
    },
    routingRule: {
      id: "rule_e840c11f-99a0-41b2-8410-99b7d21a60c4",
      eventName: "*",
      templateId: null,
      targetOverride: "https://hooks.example.com/mq",
      isActive: true,
    },
    attempts: [],
  },
  {
    id: "8b4fc2d1-6e73-419c-92b4-110fa8e72d10",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventId: "01937a80-6e73-7000-8000-000000000006",
    routingRuleId: null,
    integrationId: "int_webhook_orders",
    status: "PAUSED",
    attemptCount: 0,
    maxAttempts: 5,
    nextRetryAt: null,
    deliveredAt: null,
    createdAt: "2026-11-28T22:02:14.000Z",
    updatedAt: "2026-11-28T22:02:14.000Z",
    event: {
      id: "01937a80-6e73-7000-8000-000000000006",
      eventName: "shopify.orders.paid",
      direction: "INBOUND",
      recipient: { webhookUrl: "https://erp.example.com/webhooks/shopify" },
      payload: {
        id: 820982911946154508,
        financial_status: "paid",
        total_price: "249.00",
        customer_token: "[REDACTED]",
      },
      scheduledFor: null,
      schemaWarnings: null,
      inboundSourceId: "src_shopify_orders",
      createdAt: "2026-11-28T22:02:14.000Z",
    },
    integration: {
      id: "int_webhook_orders",
      name: "Shopify Storefront Orders",
      channel: "WEBHOOK",
      provider: "CUSTOM_WEBHOOK",
      isActive: true,
    },
    routingRule: null,
    attempts: [],
  },
  {
    id: "d9a01c77-40be-4c11-a210-89f0e21b4c09",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventId: "01937a80-40be-7000-8000-000000000007",
    routingRuleId: "rule_3fa85f64-5717-4562-b3fc-2c963f66afa6",
    integrationId: "int_webhook_orders",
    status: "CANCELED",
    attemptCount: 0,
    maxAttempts: 5,
    nextRetryAt: null,
    deliveredAt: null,
    createdAt: "2026-11-28T21:48:00.000Z",
    updatedAt: "2026-11-28T21:49:12.000Z",
    event: {
      id: "01937a80-40be-7000-8000-000000000007",
      eventName: "order.paid",
      direction: "OUTBOUND",
      recipient: { webhookUrl: "https://api.example.com/hooks/kestrel" },
      payload: { orderId: "ord_8994", amount: 39.0, currency: "USD" },
      scheduledFor: null,
      schemaWarnings: null,
      inboundSourceId: null,
      createdAt: "2026-11-28T21:48:00.000Z",
    },
    integration: {
      id: "int_webhook_orders",
      name: "Order Fulfillment Webhook",
      channel: "WEBHOOK",
      provider: "CUSTOM_WEBHOOK",
      isActive: true,
    },
    routingRule: {
      id: "rule_3fa85f64-5717-4562-b3fc-2c963f66afa6",
      eventName: "order.*",
      templateId: null,
      targetOverride: "https://api.example.com/hooks/kestrel",
      isActive: true,
    },
    attempts: [],
  },
  {
    id: "41f0b8c6-aa21-48d0-931a-77e4c102f8b2",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventId: "01937a80-aa21-7000-8000-000000000008",
    routingRuleId: null,
    integrationId: "int_webhook_audit",
    status: "DELIVERED",
    attemptCount: 1,
    maxAttempts: 5,
    nextRetryAt: null,
    deliveredAt: "2026-11-28T21:30:10.046Z",
    createdAt: "2026-11-28T21:30:10.000Z",
    updatedAt: "2026-11-28T21:30:10.046Z",
    event: {
      id: "01937a80-aa21-7000-8000-000000000008",
      eventName: "github.push",
      direction: "INBOUND",
      recipient: { webhookUrl: "https://receiver.example.com/hooks/github" },
      payload: {
        ref: "refs/heads/main",
        repository: "demo-store/webhook-worker",
        commitSha: "9f3c81a",
      },
      scheduledFor: null,
      schemaWarnings: null,
      inboundSourceId: "src_github_deploys",
      createdAt: "2026-11-28T21:30:10.000Z",
    },
    integration: {
      id: "int_webhook_audit",
      name: "Audit Lakehouse Sink",
      channel: "WEBHOOK",
      provider: "CUSTOM_WEBHOOK",
      isActive: true,
    },
    routingRule: null,
    attempts: [
      {
        id: "att_801",
        deliveryId: "41f0b8c6-aa21-48d0-931a-77e4c102f8b2",
        attemptNumber: 1,
        requestPayload: {
          ref: "refs/heads/main",
          repository: "demo-store/webhook-worker",
        },
        responseStatus: 202,
        responseBody: '{"queued":true}',
        errorMessage: null,
        durationMs: 46,
        createdAt: "2026-11-28T21:30:10.046Z",
      },
    ],
  },
  {
    id: "77e12a90-19c4-4f02-8812-0c3b91a4d501",
    workspaceId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    eventId: "01937a80-19c4-7000-8000-000000000009",
    routingRuleId: "rule_8f14e45f-ceea-467a-9a38-7b2c1d9e04f1",
    integrationId: "int_mailgun_eu",
    status: "PENDING",
    attemptCount: 0,
    maxAttempts: 5,
    nextRetryAt: null,
    deliveredAt: null,
    createdAt: "2026-11-28T21:15:00.000Z",
    updatedAt: "2026-11-28T21:15:00.000Z",
    event: {
      id: "01937a80-19c4-7000-8000-000000000009",
      eventName: "order.paid",
      direction: "OUTBOUND",
      recipient: { email: "[REDACTED]" },
      payload: { orderId: "ord_8991", amount: 310.5, currency: "EUR" },
      scheduledFor: null,
      schemaWarnings: null,
      inboundSourceId: null,
      createdAt: "2026-11-28T21:15:00.000Z",
    },
    integration: {
      id: "int_mailgun_eu",
      name: "Transactional Mailgun EU",
      channel: "EMAIL",
      provider: "MAILGUN",
      isActive: true,
    },
    routingRule: {
      id: "rule_8f14e45f-ceea-467a-9a38-7b2c1d9e04f1",
      eventName: "order.paid",
      templateId: "tpl_order_receipt",
      targetOverride: "payload.customer.email",
      isActive: true,
    },
    attempts: [],
  },
];

export function matchesRoutingPattern(
  rulePattern: string,
  eventName: string
): boolean {
  const pattern = rulePattern.trim();
  const target = eventName.trim();
  if (!pattern || !target) return false;
  if (pattern === "*") return true;
  if (pattern.endsWith(".*")) {
    const prefix = pattern.slice(0, -1);
    return target.startsWith(prefix) && target.length > prefix.length;
  }
  return pattern === target;
}

/**
 * Deterministic Draft-07 JSON Schema + dot-path variable inference matching
 * NestJS `EventSchemasService.inferSchema` (`POST /v1/schemas/infer`).
 */
export function inferDraft07SchemaFromPayload(
  samplePayload: Record<string, unknown>
): InferSchemaResponse {
  const variablesSet = new Set<string>();

  function inferNode(
    value: unknown,
    pathPrefix: string
  ): Record<string, unknown> {
    if (value === null) {
      return { type: "null" };
    }
    if (Array.isArray(value)) {
      const itemSchema =
        value.length > 0 ? inferNode(value[0], "") : { type: "string" };
      return {
        type: "array",
        items: itemSchema,
      };
    }
    if (typeof value === "object") {
      const obj = value as Record<string, unknown>;
      const properties: Record<string, unknown> = {};
      const required: string[] = [];

      for (const key of Object.keys(obj)) {
        const dotPath = pathPrefix ? `${pathPrefix}.${key}` : key;
        variablesSet.add(dotPath);
        const propVal = obj[key];
        if (propVal !== undefined) {
          required.push(key);
        }
        properties[key] = inferNode(propVal, dotPath);
      }

      return {
        type: "object",
        properties,
        ...(required.length > 0 ? { required } : {}),
      };
    }
    if (typeof value === "number") {
      return { type: "number" };
    }
    if (typeof value === "boolean") {
      return { type: "boolean" };
    }
    if (typeof value === "string") {
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return { type: "string", format: "email" };
      }
      if (/^https?:\/\//.test(value)) {
        return { type: "string", format: "uri" };
      }
      if (
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(
          value
        )
      ) {
        return { type: "string", format: "date-time" };
      }
      return { type: "string" };
    }
    return { type: "string" };
  }

  const root = inferNode(samplePayload, "");
  return {
    jsonSchema: {
      $schema: "http://json-schema.org/draft-07/schema#",
      ...root,
    },
    variables: Array.from(variablesSet).sort(),
  };
}

interface DemoStoreState {
  deliveries: DeliveryDetailResponse[];
  integrations: IntegrationItem[];
  templates: TemplateItem[];
  rules: RoutingRuleItem[];
  schemas: EventSchemaItem[];
  inboundSources: InboundSourceItem[];
  apiKeys: ApiKeyItem[];
  members: WorkspaceMemberItem[];
  idempotencyCache: Map<string, SendEventResponse>;
  eventIdempotencyKeys: Map<string, string | null>;
  extraEventsCount: number;
}

const demoState: DemoStoreState = {
  deliveries: [...INITIAL_DEMO_DELIVERIES],
  integrations: [...INITIAL_DEMO_INTEGRATIONS],
  templates: [...INITIAL_DEMO_TEMPLATES],
  rules: [...DEMO_ROUTING_RULES],
  schemas: [...DEMO_EVENT_SCHEMAS],
  inboundSources: [...INITIAL_DEMO_INBOUND_SOURCES],
  apiKeys: [...INITIAL_DEMO_API_KEYS],
  members: [...INITIAL_DEMO_MEMBERS],
  idempotencyCache: new Map<string, SendEventResponse>(),
  eventIdempotencyKeys: new Map(INITIAL_DEMO_DELIVERIES.map((d, i) => [d.eventId, `demo-event-${i + 1}`])),
  extraEventsCount: 0,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "X-RateLimit-Limit": "3000",
      "X-RateLimit-Remaining": "2994",
    },
  });
}

function encodeDemoCursor(deliveryId: string): string {
  if (typeof btoa === "function") {
    return btoa(JSON.stringify({ id: deliveryId }));
  }
  return deliveryId;
}

function decodeDemoCursor(cursor: string): string | null {
  try {
    if (typeof atob === "function") {
      const parsed = JSON.parse(atob(cursor)) as { id?: string };
      if (typeof parsed.id === "string") return parsed.id;
    }
  } catch {
    // Fallback to raw cursor string
  }
  return cursor || null;
}

function createDemoFetch(workspaceId: string): typeof globalThis.fetch {
  return async (input, init) => {
    const rawUrl =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const parsedUrl = new URL(rawUrl);
    const method = (init?.method ?? "GET").toUpperCase();
    const path = parsedUrl.pathname.replace(/^\/v1/, "");

    await new Promise((resolve) => setTimeout(resolve, 110));

    // POST /v1/events
    if (method === "POST" && path === "/events") {
      const rawBody = typeof init?.body === "string" ? init.body : "{}";
      const body = JSON.parse(rawBody) as {
        event?: string;
        payload?: Record<string, unknown>;
        recipient?: Record<string, unknown>;
        deliverAt?: string;
        idempotencyKey?: string;
      };

      const eventName = body.event?.trim() ?? "";
      if (!eventName) {
        return new Response(
          JSON.stringify({
            type: "https://errors.kestrelmq.dev/bad-request",
            title: "Bad Request",
            status: 400,
            detail: "Field `event` must be a non-empty event name.",
            instance: "/v1/events",
            timestamp: new Date().toISOString(),
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/problem+json" },
          }
        );
      }

      const idemKey = body.idempotencyKey?.trim() || null;
      if (idemKey) {
        const cacheKey = `${workspaceId}:${idemKey}`;
        const existing = demoState.idempotencyCache.get(cacheKey);
        if (existing) {
          return jsonResponse({ ...existing, idempotentReplay: true }, 202);
        }
      }

      const nowIso = new Date().toISOString();
      const scheduledFor = body.deliverAt
        ? new Date(body.deliverAt).toISOString()
        : null;
      const isFutureSchedule =
        scheduledFor !== null && new Date(scheduledFor).getTime() > Date.now();
      const simulateFailure = Boolean(body.payload?.__simulate500);

      const matchedRules = demoState.rules.filter(
        (rule) => rule.isActive && matchesRoutingPattern(rule.eventName, eventName)
      );

      const effectiveRules =
        matchedRules.length > 0
          ? matchedRules
          : [
              {
                id: null,
                eventName,
                integrationId:
                  demoState.integrations[0]?.id ?? "int_webhook_orders",
                integrationName:
                  demoState.integrations[0]?.name ?? "Order Fulfillment Webhook",
                channel:
                  demoState.integrations[0]?.channel ??
                  ("WEBHOOK" as IntegrationChannel),
                templateId: null,
                targetOverride: null,
              },
            ];

      const eventId = makeUuid();
      demoState.eventIdempotencyKeys.set(eventId, idemKey);
      const createdSummaries: IngestedDeliverySummary[] = [];

      for (const rule of effectiveRules) {
        const deliveryId = makeUuid();
        const integration = demoState.integrations.find(
          (i) => i.id === rule.integrationId
        );
        const channel = integration?.channel ?? rule.channel ?? "WEBHOOK";
        const provider =
          integration?.provider ??
          (channel === "EMAIL"
            ? "MAILGUN"
            : channel === "TELEGRAM"
              ? "TELEGRAM_BOT"
              : "CUSTOM_WEBHOOK");

        const initialStatus: IngestedDeliverySummary["status"] = isFutureSchedule
          ? "SCHEDULED"
          : simulateFailure
            ? "RETRYING"
            : "PENDING";

        createdSummaries.push({
          id: deliveryId,
          routingRuleId: rule.id,
          integrationId: rule.integrationId,
          status: initialStatus,
          scheduledFor: isFutureSchedule ? scheduledFor : null,
        });

        const cleanPayload = { ...(body.payload ?? {}) };
        delete cleanPayload.__simulate500;

        const deliveredIso = new Date(Date.now() + 24).toISOString();

        const detailRecord: DeliveryDetailResponse = {
          id: deliveryId,
          workspaceId,
          eventId,
          routingRuleId: rule.id,
          integrationId: rule.integrationId,
          status: isFutureSchedule
            ? "SCHEDULED"
            : simulateFailure
              ? "RETRYING"
              : "DELIVERED",
          attemptCount: isFutureSchedule ? 0 : 1,
          maxAttempts: 5,
          nextRetryAt: simulateFailure
            ? new Date(Date.now() + 10_000).toISOString()
            : null,
          deliveredAt:
            !isFutureSchedule && !simulateFailure ? deliveredIso : null,
          createdAt: nowIso,
          updatedAt:
            !isFutureSchedule && !simulateFailure ? deliveredIso : nowIso,
          event: {
            id: eventId,
            eventName,
            direction: "OUTBOUND",
            recipient: body.recipient ?? null,
            payload: cleanPayload,
            scheduledFor: isFutureSchedule ? scheduledFor : null,
            schemaWarnings: null,
            inboundSourceId: null,
            createdAt: nowIso,
          },
          integration: {
            id: rule.integrationId,
            name:
              integration?.name ??
              rule.integrationName ??
              "Order Fulfillment Webhook",
            channel,
            provider,
            isActive: true,
          },
          routingRule: rule.id
            ? {
                id: rule.id,
                eventName: rule.eventName,
                templateId: rule.templateId,
                targetOverride: rule.targetOverride,
                isActive: true,
              }
            : null,
          attempts: isFutureSchedule
            ? []
            : [
                {
                  id: makeUuid(),
                  deliveryId,
                  attemptNumber: 1,
                  requestPayload: cleanPayload,
                  responseStatus: simulateFailure ? 500 : 200,
                  responseBody: simulateFailure
                    ? '{"error":"simulated 500 response"}'
                    : '{"ok":true}',
                  errorMessage: simulateFailure
                    ? "Simulated HTTP 500 — retry in 10s"
                    : null,
                  durationMs: simulateFailure ? 412 : 24,
                  createdAt: deliveredIso,
                },
              ],
        };

        demoState.deliveries.unshift(detailRecord);
      }

      demoState.extraEventsCount += 1;

      const receipt: SendEventResponse = {
        eventId,
        eventName,
        workspaceId,
        idempotencyKey: idemKey,
        idempotentReplay: false,
        scheduledFor: isFutureSchedule ? scheduledFor : null,
        schemaWarnings: null,
        deliveryIds: createdSummaries.map((d) => d.id),
        deliveries: createdSummaries,
        createdAt: nowIso,
      };

      if (idemKey) {
        demoState.idempotencyCache.set(`${workspaceId}:${idemKey}`, receipt);
      }

      return jsonResponse(receipt, 202);
    }

    // GET /v1/deliveries (with keyset cursor, status, eventName, integrationId)
    if (method === "GET" && path === "/deliveries") {
      const terms = parsedUrl.searchParams.getAll("q");
      const q = terms[0]?.trim();
      if (terms.length > 1 || (q !== undefined && (q.length === 0 || q.length > 255))) {
        return jsonResponse({ type: "about:blank", title: "Bad Request", status: 400, detail: "q must be a single term of 1–255 characters", instance: "/v1/deliveries" }, 400);
      }
      const statusFilter = parsedUrl.searchParams.get("status");
      const eventNameFilter = parsedUrl.searchParams
        .get("eventName")
        ?.toLowerCase();
      const integrationIdFilter = parsedUrl.searchParams.get("integrationId");
      const cursorParam = parsedUrl.searchParams.get("cursor");
      const limit = Math.max(
        1,
        Number(parsedUrl.searchParams.get("limit") ?? "6")
      );

      const filtered = demoState.deliveries.filter((d) => {
        if (q !== undefined) {
          const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q);
          const payload = d.event.payload;
          const matches = d.event.eventName.toLowerCase().includes(q.toLowerCase()) ||
            demoState.eventIdempotencyKeys.get(d.eventId) === q ||
            (uuid && (d.id.toLowerCase() === q.toLowerCase() || d.eventId.toLowerCase() === q.toLowerCase())) ||
            d.status.toLowerCase() === q.toLowerCase() ||
            (typeof payload === "object" && payload !== null && !Array.isArray(payload) && Object.hasOwn(payload, q));
          if (!matches) return false;
        }

        if (statusFilter && d.status !== statusFilter) return false;
        if (integrationIdFilter && d.integrationId !== integrationIdFilter) {
          return false;
        }
        if (q !== undefined && parsedUrl.searchParams.has("eventName") &&
          d.event.eventName !== parsedUrl.searchParams.get("eventName")?.trim()) return false;
        if (
          q === undefined && eventNameFilter &&
          !d.event.eventName.toLowerCase().includes(eventNameFilter) &&
          !d.id.toLowerCase().includes(eventNameFilter)
        ) {
          return false;
        }
        return true;
      });

      if (q !== undefined) filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));

      let startIndex = 0;
      if (cursorParam) {
        const afterId = decodeDemoCursor(cursorParam);
        if (afterId) {
          const foundIdx = filtered.findIndex((d) => d.id === afterId);
          if (foundIdx >= 0) {
            startIndex = foundIdx + 1;
          }
        }
      }

      const slice = filtered.slice(startIndex, startIndex + limit);
      const hasMore = startIndex + limit < filtered.length;
      const lastItem = slice.at(-1);

      const items: DeliveryListItem[] = slice.map((d) => ({
        id: d.id,
        workspaceId,
        eventId: d.eventId,
        routingRuleId: d.routingRuleId,
        integrationId: d.integrationId,
        status: d.status,
        attemptCount: d.attemptCount,
        maxAttempts: d.maxAttempts,
        nextRetryAt: d.nextRetryAt,
        deliveredAt: d.deliveredAt,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
        event: {
          id: d.event.id,
          eventName: d.event.eventName,
          direction: d.event.direction,
          scheduledFor: d.event.scheduledFor,
          createdAt: d.event.createdAt,
        },
        integration: d.integration
          ? {
              id: d.integration.id,
              name: d.integration.name,
              channel: d.integration.channel,
              provider: d.integration.provider,
            }
          : null,
      }));

      const payload: PaginatedDeliveriesResponse = {
        data: items,
        nextCursor: hasMore && lastItem ? encodeDemoCursor(lastItem.id) : null,
        hasMore,
      };
      return jsonResponse(payload, 200);
    }

    // GET /v1/deliveries/:id
    const detailMatch = path.match(/^\/deliveries\/([^/]+)$/);
    if (method === "GET" && detailMatch) {
      const targetId = decodeURIComponent(detailMatch[1]);
      const item = demoState.deliveries.find((d) => d.id === targetId);
      if (!item) {
        return new Response(
          JSON.stringify({
            type: "https://errors.kestrelmq.dev/not-found",
            title: "Not Found",
            status: 404,
            detail: `Delivery ${targetId} not found.`,
            instance: `/v1${path}`,
            timestamp: new Date().toISOString(),
          }),
          { status: 404, headers: { "Content-Type": "application/problem+json" } }
        );
      }
      return jsonResponse({ ...item, workspaceId }, 200);
    }

    // POST /v1/deliveries/:id/replay
    const replayMatch = path.match(/^\/deliveries\/([^/]+)\/replay$/);
    if (method === "POST" && replayMatch) {
      const targetId = decodeURIComponent(replayMatch[1]);
      const idx = demoState.deliveries.findIndex((d) => d.id === targetId);
      if (idx >= 0) {
        const current = demoState.deliveries[idx];
        const updated: DeliveryDetailResponse = {
          ...current,
          status: "PENDING",
          maxAttempts: current.attemptCount + 5,
          nextRetryAt: null,
          updatedAt: new Date().toISOString(),
        };
        demoState.deliveries[idx] = updated;
        const resp: ReplayDeliveryResponse = {
          id: updated.id,
          workspaceId,
          eventId: updated.eventId,
          status: "PENDING",
          attemptCount: updated.attemptCount,
          maxAttempts: updated.maxAttempts,
          nextRetryAt: null,
          replayed: true,
          jobId: `replay:${updated.id}:${Date.now()}`,
        };
        return jsonResponse(resp, 200);
      }
    }

    // POST /v1/deliveries/:id/cancel
    const cancelMatch = path.match(/^\/deliveries\/([^/]+)\/cancel$/);
    if (method === "POST" && cancelMatch) {
      const targetId = decodeURIComponent(cancelMatch[1]);
      const idx = demoState.deliveries.findIndex((d) => d.id === targetId);
      if (idx >= 0) {
        const current = demoState.deliveries[idx];
        if (
          current.status === "DELIVERED" ||
          current.status === "FAILED" ||
          current.status === "CANCELED"
        ) {
          return new Response(
            JSON.stringify({
              type: "https://errors.kestrelmq.dev/bad-request",
              title: "Bad Request",
              status: 400,
              detail: `Cannot cancel delivery in terminal status ${current.status}.`,
              instance: `/v1${path}`,
              timestamp: new Date().toISOString(),
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/problem+json" },
            }
          );
        }
        const updated: DeliveryDetailResponse = {
          ...current,
          status: "CANCELED",
          nextRetryAt: null,
          updatedAt: new Date().toISOString(),
        };
        demoState.deliveries[idx] = updated;
        const resp: CancelDeliveryResponse = {
          id: updated.id,
          workspaceId,
          eventId: updated.eventId,
          status: "CANCELED",
          nextRetryAt: null,
          canceled: true,
          removedFromQueue: true,
        };
        return jsonResponse(resp, 200);
      }
    }

    // GET /v1/analytics/summary
    if (method === "GET" && path === "/analytics/summary") {
      const windowParam =
        (parsedUrl.searchParams.get("window") as AnalyticsWindow | null) ??
        "24h";
      const multiplier =
        windowParam === "30d" ? 24 : windowParam === "7d" ? 6 : 1;
      const now = new Date();
      const hours = windowParam === "30d" ? 720 : windowParam === "7d" ? 168 : 24;
      const from = new Date(now.getTime() - hours * 3600_000).toISOString();

      const failedInMem = demoState.deliveries.filter(
        (d) => d.status === "FAILED"
      ).length;
      const retryingInMem = demoState.deliveries.filter(
        (d) => d.status === "RETRYING"
      ).length;
      const pendingInMem = demoState.deliveries.filter(
        (d) => d.status === "PENDING"
      ).length;
      const scheduledInMem = demoState.deliveries.filter(
        (d) => d.status === "SCHEDULED"
      ).length;
      const pausedInMem = demoState.deliveries.filter(
        (d) => d.status === "PAUSED"
      ).length;
      const processingInMem = demoState.deliveries.filter(
        (d) => d.status === "PROCESSING"
      ).length;
      const canceledInMem = demoState.deliveries.filter(
        (d) => d.status === "CANCELED"
      ).length;

      const summary: AnalyticsSummaryResponse = {
        workspaceId,
        window: windowParam,
        from,
        to: now.toISOString(),
        totalEvents: 148_920 * multiplier + demoState.extraEventsCount,
        totalDeliveries: 214_480 * multiplier + demoState.deliveries.length,
        deliveriesByStatus: {
          DELIVERED: 214_137 * multiplier,
          FAILED: 36 * multiplier + failedInMem,
          RETRYING: retryingInMem,
          PROCESSING: processingInMem,
          PENDING: pendingInMem,
          SCHEDULED: scheduledInMem,
          PAUSED: pausedInMem,
          CANCELED: canceledInMem,
        },
        successRate: windowParam === "30d" ? 99.91 : windowParam === "7d" ? 99.87 : 99.84,
        avgDurationMs: windowParam === "30d" ? 15.1 : 14.2,
        p95DurationMs: windowParam === "30d" ? 26.8 : windowParam === "7d" ? 24.9 : 23.4,
        cached: true,
      };
      return jsonResponse(summary, 200);
    }

    return jsonResponse({ ok: true }, 200);
  };
}

// ---------------------------------------------------------------------------
// Workspace API Key Cache & @kestrelmq/sdk Client Factory
// ---------------------------------------------------------------------------

const WORKSPACE_API_KEY_STORAGE_PREFIX = "kmq.workspace_api_key.";

interface CachedWorkspaceApiKeyRecord {
  keyId?: string;
  apiKey: string;
}

function readCachedWorkspaceApiKeyRecord(
  workspaceId: string
): CachedWorkspaceApiKeyRecord | null {
  if (typeof window === "undefined" || !workspaceId) return null;
  try {
    const raw = window.localStorage.getItem(
      `${WORKSPACE_API_KEY_STORAGE_PREFIX}${workspaceId}`
    );
    if (!raw) return null;
    if (raw.startsWith("{")) {
      const parsed = JSON.parse(raw) as Partial<CachedWorkspaceApiKeyRecord>;
      if (typeof parsed?.apiKey === "string" && parsed.apiKey.startsWith("kmq_live_")) {
        return { keyId: parsed.keyId, apiKey: parsed.apiKey };
      }
      return null;
    }
    if (raw.startsWith("kmq_live_")) {
      return { apiKey: raw };
    }
    return null;
  } catch {
    return null;
  }
}

export function getCachedWorkspaceApiKey(workspaceId: string): string | null {
  return readCachedWorkspaceApiKeyRecord(workspaceId)?.apiKey ?? null;
}

export function setCachedWorkspaceApiKey(
  workspaceId: string,
  apiKey: string,
  keyId?: string
): void {
  if (typeof window === "undefined" || !workspaceId) return;
  try {
    const payload: CachedWorkspaceApiKeyRecord = { apiKey, ...(keyId ? { keyId } : {}) };
    window.localStorage.setItem(
      `${WORKSPACE_API_KEY_STORAGE_PREFIX}${workspaceId}`,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedWorkspaceApiKey(
  workspaceId: string,
  onlyIfKeyIdMatches?: string
): void {
  if (typeof window === "undefined" || !workspaceId) return;
  try {
    if (onlyIfKeyIdMatches) {
      const existing = readCachedWorkspaceApiKeyRecord(workspaceId);
      if (existing?.keyId && existing.keyId !== onlyIfKeyIdMatches) {
        return;
      }
    }
    window.localStorage.removeItem(
      `${WORKSPACE_API_KEY_STORAGE_PREFIX}${workspaceId}`
    );
  } catch {
    // Ignore storage errors
  }
}

async function provisionWorkspaceTestApiKey(
  workspaceId: string
): Promise<string | null> {
  try {
    const created = await restRequest<CreatedApiKeyResponse>({
      method: "POST",
      path: `/workspaces/${encodeURIComponent(workspaceId)}/api-keys`,
      workspaceId,
      body: { name: "Control Plane Console" },
    });
    if (created?.apiKey?.startsWith("kmq_live_")) {
      setCachedWorkspaceApiKey(workspaceId, created.apiKey, created.id);
      recordMintedLiveApiKey(created);
      return created.apiKey;
    }
    return null;
  } catch {
    return null;
  }
}

export interface CreateKestrelSdkClientOptions {
  demoMode?: boolean;
  apiKey?: string | null;
  /** Called once after a 401; resolves true when the cookie session was rotated. */
  onRefreshSession?: () => Promise<boolean>;
}

/**
 * Builds the SDK client for the control plane. Browser sessions authenticate
 * with HttpOnly cookies (`credentials: "include"`); no bearer token is attached
 * unless an explicit `kmq_live_*` API key is supplied (ingestion endpoints).
 */
export function createKestrelSdkClient(
  workspaceId?: string,
  options: CreateKestrelSdkClientOptions = {}
): KestrelClient {
  if (options.demoMode) {
    const demoWorkspaceId =
      workspaceId?.trim() || INITIAL_DEMO_WORKSPACES[0].id;
    return new KestrelClient({
      baseUrl: KESTREL_API_URL,
      apiKey: DEMO_API_KEY,
      workspaceId: demoWorkspaceId,
      fetch: createDemoFetch(demoWorkspaceId),
    });
  }

  const resolvedWorkspaceId = workspaceId?.trim() || "";
  const explicitApiKey = options.apiKey?.trim() || null;

  const liveFetch: typeof globalThis.fetch = async (input, init) => {
    const rawUrl =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const parsedUrl = new URL(rawUrl, KESTREL_API_URL);
    const isIngestionEndpoint =
      parsedUrl.pathname.endsWith("/v1/events") ||
      parsedUrl.pathname.endsWith("/v1/events/bulk");

    const send = async (
      apiKey: string | null,
      forceCoreToken = false
    ): Promise<Response> => {
      const merged = new Headers(init?.headers);
      // The SDK always sets a placeholder Authorization header; cookies replace it.
      merged.delete("Authorization");
      merged.set("X-KestrelMQ-Client", "dashboard");
      if (apiKey && apiKey.startsWith("kmq_live_")) {
        merged.set("Authorization", `Bearer ${apiKey}`);
        merged.set("X-API-Key", apiKey);
      } else if (isCloudMode && resolvedWorkspaceId) {
        // Cloud mode: workspace-scoped Core JWT obtained via the Cloud session exchange.
        merged.set(
          "Authorization",
          `Bearer ${await getCoreAccessToken(resolvedWorkspaceId, forceCoreToken)}`
        );
      }
      if (resolvedWorkspaceId) {
        merged.set("X-Workspace-Id", resolvedWorkspaceId);
      }
      return globalThis.fetch(input, {
        ...init,
        headers: merged,
        credentials: isCloudMode ? "omit" : "include",
      });
    };

    let cachedKey = isIngestionEndpoint
      ? explicitApiKey || getCachedWorkspaceApiKey(resolvedWorkspaceId)
      : null;

    if (isIngestionEndpoint && !cachedKey && resolvedWorkspaceId) {
      cachedKey = await provisionWorkspaceTestApiKey(resolvedWorkspaceId);
    }

    let response = await send(cachedKey);

    if (response.status === 401 && isIngestionEndpoint && !explicitApiKey) {
      if (cachedKey) clearCachedWorkspaceApiKey(resolvedWorkspaceId);
      const minted = resolvedWorkspaceId
        ? await provisionWorkspaceTestApiKey(resolvedWorkspaceId)
        : null;
      if (minted) {
        response = await send(minted);
      }
    }

    if (
      response.status === 401 &&
      !isIngestionEndpoint &&
      isCloudMode &&
      resolvedWorkspaceId
    ) {
      invalidateCoreToken(resolvedWorkspaceId);
      response = await send(null, true);
    } else if (
      response.status === 401 &&
      !isIngestionEndpoint &&
      !isCloudMode &&
      options.onRefreshSession &&
      (await options.onRefreshSession())
    ) {
      response = await send(null);
    }

    if (isCloudMode && response.status === 402 && resolvedWorkspaceId) {
      markWorkspaceSuspended(resolvedWorkspaceId);
    }

    return response;
  };

  return new KestrelClient({
    baseUrl: getRuntimeBaseUrl(),
    apiKey: explicitApiKey || "kmq_unauthenticated",
    workspaceId: resolvedWorkspaceId || undefined,
    fetch: liveFetch,
  });
}

// ---------------------------------------------------------------------------
// Section 2: Outbound Integrations, Templates & Routing Rules API
// ---------------------------------------------------------------------------

export async function fetchWorkspaceIntegrations(
  workspaceId: string,
  demoMode: boolean
): Promise<IntegrationItem[]> {
  if (demoMode) {
    return demoState.integrations.map((i) => ({ ...i, workspaceId }));
  }

  const payload = await restRequest<
    IntegrationItem[] | { data?: IntegrationItem[]; integrations?: IntegrationItem[] }
  >({
    method: "GET",
    path: "/integrations",
    workspaceId,
  });
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.integrations)) return payload.integrations;
  return [];
}

export async function createWorkspaceIntegration(
  workspaceId: string,
  input: CreateIntegrationInput,
  demoMode: boolean
): Promise<IntegrationItem> {
  if (demoMode) {
    const now = new Date().toISOString();
    const targetHint =
      input.provider === "CUSTOM_WEBHOOK"
        ? input.credentials.url
        : input.provider === "MAILGUN"
          ? `${input.credentials.from} · ${input.credentials.region ?? "US"}`
          : input.credentials.defaultChatId
            ? `chat_id: ${input.credentials.defaultChatId}`
            : "Telegram Bot API";

    const created: IntegrationItem = {
      id: `int_${makeUuid().slice(0, 8)}`,
      workspaceId,
      name: input.name.trim(),
      channel: input.channel,
      provider: input.provider,
      isActive: input.isActive ?? true,
      targetHint,
      createdAt: now,
      updatedAt: now,
    };
    demoState.integrations = [created, ...demoState.integrations];
    return created;
  }

  return restRequest<IntegrationItem>({
    method: "POST",
    path: "/integrations",
    workspaceId,
    body: {
      name: input.name.trim(),
      channel: input.channel,
      provider: input.provider,
      credentials: input.credentials,
      isActive: input.isActive ?? true,
    },
  });
}

// ---------------------------------------------------------------------------
// Echo Sandbox (`/v1/sandbox/sink/:workspaceId`)
// ---------------------------------------------------------------------------

export type SandboxSimulateMode = "200" | "500" | "429" | "timeout";

export interface SandboxRequestItem {
  id: string;
  receivedAt: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
  /** Status the sink answered with, when recorded. */
  responseStatus?: number;
  signatureValid?: boolean | null;
  bodyTruncated?: boolean;
  mode?: SandboxSimulateMode;
}

/** Public sink URL; the response mode is stored server-side via `/config`. */
export function getSandboxSinkUrl(workspaceId: string): string {
  return `${getApiV1BaseUrl()}/sandbox/sink/${encodeURIComponent(workspaceId)}`;
}

const DEMO_SANDBOX_REQUESTS: SandboxRequestItem[] = [];
let demoSandboxMode: SandboxSimulateMode = "200";

const SANDBOX_MODES: readonly string[] = ["200", "500", "429", "timeout"];

function parseSandboxMode(raw: unknown): SandboxSimulateMode {
  const r = (raw ?? {}) as Record<string, unknown>;
  const value = String(r.mode ?? r.simulate ?? r.status ?? "200");
  return SANDBOX_MODES.includes(value) ? (value as SandboxSimulateMode) : "200";
}

/** `GET /v1/sandbox/sink/:workspaceId/config` */
export async function fetchSandboxConfig(
  workspaceId: string,
  demoMode: boolean
): Promise<SandboxSimulateMode> {
  if (demoMode) return demoSandboxMode;
  const raw = await restRequest<unknown>({
    method: "GET",
    path: `/sandbox/sink/${encodeURIComponent(workspaceId)}/config`,
    workspaceId,
  });
  return parseSandboxMode(raw);
}

/** `PATCH /v1/sandbox/sink/:workspaceId/config` */
export async function updateSandboxConfig(
  workspaceId: string,
  mode: SandboxSimulateMode,
  demoMode: boolean
): Promise<SandboxSimulateMode> {
  if (demoMode) {
    demoSandboxMode = mode;
    return mode;
  }
  const raw = await restRequest<unknown>({
    method: "PATCH",
    path: `/sandbox/sink/${encodeURIComponent(workspaceId)}/config`,
    workspaceId,
    body: { mode },
  });
  return raw && typeof raw === "object" ? parseSandboxMode(raw) : mode;
}

function normalizeSandboxRequests(raw: unknown): SandboxRequestItem[] {
  const list: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object"
      ? ((raw as { data?: unknown[]; requests?: unknown[] }).data ??
        (raw as { requests?: unknown[] }).requests ??
        [])
      : [];
  return list.slice(0, 20).map((entry, index) => {
    const r = (entry ?? {}) as Record<string, unknown>;
    return {
      id: typeof r.id === "string" ? r.id : `req_${index}`,
      receivedAt:
        typeof r.receivedAt === "string"
          ? r.receivedAt
          : typeof r.createdAt === "string"
            ? r.createdAt
            : new Date().toISOString(),
      method: typeof r.method === "string" ? r.method : "POST",
      headers:
        r.headers && typeof r.headers === "object"
          ? (r.headers as Record<string, string>)
          : {},
      body: r.body ?? r.payload ?? null,
      signatureValid: typeof r.signatureValid === "boolean" ? r.signatureValid : null,
      bodyTruncated: r.bodyTruncated === true,
      ...(r.mode === "200" || r.mode === "500" || r.mode === "429" || r.mode === "timeout" ? { mode: r.mode } : {}),
      ...(typeof r.statusCode === "number"
        ? { responseStatus: r.statusCode }
        : typeof r.responseStatus === "number"
          ? { responseStatus: r.responseStatus }
          : {}),
    };
  });
}

export async function fetchSandboxRequests(
  workspaceId: string,
  demoMode: boolean
): Promise<SandboxRequestItem[]> {
  if (demoMode) return DEMO_SANDBOX_REQUESTS.slice(0, 20);
  const raw = await restRequest<unknown>({
    method: "GET",
    path: `/sandbox/sink/${encodeURIComponent(workspaceId)}/requests`,
    workspaceId,
  });
  return normalizeSandboxRequests(raw);
}

export interface SandboxPingResult {
  status: number;
  durationMs: number;
  timedOut: boolean;
}

/** Fires a test POST at the sink (live: uses the saved mode); non-2xx outcomes are results, not errors. */
export async function pingSandboxSink(
  workspaceId: string,
  mode: SandboxSimulateMode,
  demoMode: boolean
): Promise<SandboxPingResult> {
  const started = Date.now();
  const body = {
    event: "sandbox.ping",
    sentAt: new Date().toISOString(),
    simulate: mode,
  };
  if (demoMode) {
    const status = mode === "timeout" ? 0 : Number(mode);
    DEMO_SANDBOX_REQUESTS.unshift({
      id: `req_${makeUuid().slice(0, 8)}`,
      receivedAt: new Date().toISOString(),
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "KestrelMQ-Dashboard" },
      body,
      responseStatus: status,
    });
    DEMO_SANDBOX_REQUESTS.length = Math.min(DEMO_SANDBOX_REQUESTS.length, 20);
    return { status, durationMs: 12, timedOut: mode === "timeout" };
  }
  try {
    await restRequest<unknown>({
      method: "POST",
      path: `/sandbox/sink/${encodeURIComponent(workspaceId)}`,
      workspaceId,
      body,
      timeoutMs: 8000,
    });
    return { status: 200, durationMs: Date.now() - started, timedOut: false };
  } catch (err) {
    if (err instanceof KestrelTimeoutError) {
      return { status: 0, durationMs: Date.now() - started, timedOut: true };
    }
    const status = (err as { status?: number } | null)?.status;
    if (typeof status === "number") {
      return { status, durationMs: Date.now() - started, timedOut: false };
    }
    throw err;
  }
}

/** Re-sends the email verification link (cloud mode). */
export async function resendVerificationEmail(demoMode = false): Promise<void> {
  if (demoMode) return;
  await restRequest<void>({ method: "POST", path: "/auth/resend-verification" });
}

export async function testWorkspaceIntegration(
  workspaceId: string,
  integrationId: string,
  target: string | undefined,
  demoMode: boolean
): Promise<TestIntegrationResponse> {
  if (demoMode) {
    await new Promise((r) => setTimeout(r, 180));
    const found = demoState.integrations.find((i) => i.id === integrationId);
    if (found?.provider === "MAILGUN" && (!target || !target.trim())) {
      throw new KestrelRestError({
        status: 400,
        type: "https://errors.kestrelmq.dev/bad-request",
        title: "Bad Request",
        detail:
          "Mailgun connectivity test requires a `target` recipient email address.",
        instance: `/v1/integrations/${integrationId}/test`,
      });
    }
    return {
      ok: true,
      integrationId,
      provider: found?.provider ?? "CUSTOM_WEBHOOK",
      statusCode: 200,
      durationMs: Math.floor(42 + Math.random() * 110),
    };
  }

  return restRequest<TestIntegrationResponse>({
    method: "POST",
    path: `/integrations/${encodeURIComponent(integrationId)}/test`,
    workspaceId,
    body: target?.trim() ? { target: target.trim() } : {},
  });
}

/** `PATCH /v1/integrations/:id` */
export async function updateWorkspaceIntegration(
  workspaceId: string,
  integrationId: string,
  patch: { isActive: boolean },
  demoMode: boolean
): Promise<IntegrationItem> {
  if (demoMode) {
    const existing = demoState.integrations.find((i) => i.id === integrationId);
    if (!existing) throw new Error("Integration not found");
    const updated: IntegrationItem = {
      ...existing,
      isActive: patch.isActive,
      pausedReason: patch.isActive ? null : existing.pausedReason ?? null,
      updatedAt: new Date().toISOString(),
    };
    demoState.integrations = demoState.integrations.map((i) =>
      i.id === integrationId ? updated : i
    );
    return updated;
  }

  return restRequest<IntegrationItem>({
    method: "PATCH",
    path: `/integrations/${encodeURIComponent(integrationId)}`,
    workspaceId,
    body: patch,
  });
}

export async function deleteWorkspaceIntegration(
  workspaceId: string,
  integrationId: string,
  demoMode: boolean
): Promise<void> {
  if (demoMode) {
    demoState.integrations = demoState.integrations.filter(
      (i) => i.id !== integrationId
    );
    demoState.rules = demoState.rules.filter(
      (r) => r.integrationId !== integrationId
    );
    return;
  }

  await restRequest<void>({
    method: "DELETE",
    path: `/integrations/${encodeURIComponent(integrationId)}`,
    workspaceId,
  });
}

export async function fetchWorkspaceTemplates(
  workspaceId: string,
  demoMode: boolean
): Promise<TemplateItem[]> {
  if (demoMode) {
    return demoState.templates.map((t) => ({ ...t, workspaceId }));
  }

  try {
    const payload = await restRequest<
      TemplateItem[] | { data?: TemplateItem[]; templates?: TemplateItem[] }
    >({
      method: "GET",
      path: "/templates",
      workspaceId,
    });
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.templates)) return payload.templates;
    return [];
  } catch {
    return [];
  }
}

export async function createWorkspaceTemplate(
  workspaceId: string,
  input: CreateTemplateInput,
  demoMode: boolean
): Promise<TemplateItem> {
  if (demoMode) {
    const now = new Date().toISOString();
    const created: TemplateItem = {
      id: `tpl_${makeUuid().slice(0, 8)}`,
      workspaceId,
      name: input.name.trim(),
      subjectTemplate: input.subjectTemplate?.trim() || null,
      bodyTemplate: input.bodyTemplate,
      createdAt: now,
      updatedAt: now,
    };
    demoState.templates = [created, ...demoState.templates];
    return created;
  }

  return restRequest<TemplateItem>({
    method: "POST",
    path: "/templates",
    workspaceId,
    body: {
      name: input.name.trim(),
      ...(input.subjectTemplate?.trim()
        ? { subjectTemplate: input.subjectTemplate.trim() }
        : {}),
      bodyTemplate: input.bodyTemplate,
    },
  });
}

export async function fetchWorkspaceRules(
  workspaceId: string,
  demoMode: boolean
): Promise<RoutingRuleItem[]> {
  if (demoMode) {
    return demoState.rules.map((r) => {
      const integration = demoState.integrations.find(
        (i) => i.id === r.integrationId
      );
      const tpl = r.templateId
        ? demoState.templates.find((t) => t.id === r.templateId)
        : null;
      return {
        ...r,
        workspaceId,
        integrationName: integration?.name ?? r.integrationName,
        channel: integration?.channel ?? r.channel,
        templateName: tpl?.name ?? r.templateName ?? null,
      };
    });
  }

  const payload = await restRequest<
    RoutingRuleItem[] | { data?: RoutingRuleItem[]; rules?: RoutingRuleItem[] }
  >({
    method: "GET",
    path: "/rules",
    workspaceId,
  });
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.rules)) return payload.rules;
  return [];
}

export async function createWorkspaceRule(
  workspaceId: string,
  input: CreateRoutingRuleInput,
  demoMode: boolean
): Promise<RoutingRuleItem> {
  if (demoMode) {
    const now = new Date().toISOString();
    const integration = demoState.integrations.find(
      (i) => i.id === input.integrationId
    );
    const tpl = input.templateId
      ? demoState.templates.find((t) => t.id === input.templateId)
      : null;

    const normalizedCondition =
      input.condition &&
      typeof input.condition === "object" &&
      !Array.isArray(input.condition) &&
      Object.keys(input.condition).length > 0
        ? input.condition
        : null;
    const normalizedTransform = input.payloadTransform?.trim() || null;

    const created: RoutingRuleItem = {
      id: `rule_${makeUuid().slice(0, 8)}`,
      workspaceId,
      eventName: input.eventName.trim(),
      integrationId: input.integrationId,
      integrationName: integration?.name,
      channel: integration?.channel,
      templateId: input.templateId || null,
      templateName: tpl?.name ?? null,
      targetOverride: input.targetOverride?.trim() || null,
      condition: normalizedCondition,
      payloadTransform: normalizedTransform,
      isActive: input.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    demoState.rules = [created, ...demoState.rules];
    return created;
  }

  return restRequest<RoutingRuleItem>({
    method: "POST",
    path: "/rules",
    workspaceId,
    body: {
      eventName: input.eventName.trim(),
      integrationId: input.integrationId,
      ...(input.templateId?.trim()
        ? { templateId: input.templateId.trim() }
        : {}),
      ...(input.targetOverride?.trim()
        ? { targetOverride: input.targetOverride.trim() }
        : {}),
      ...(input.condition !== undefined ? { condition: input.condition } : {}),
      ...(input.payloadTransform !== undefined
        ? { payloadTransform: input.payloadTransform?.trim() || null }
        : {}),
      isActive: input.isActive ?? true,
    },
  });
}

export async function updateWorkspaceRule(
  workspaceId: string,
  ruleId: string,
  input: UpdateRoutingRuleInput,
  demoMode: boolean
): Promise<RoutingRuleItem> {
  if (demoMode) {
    const idx = demoState.rules.findIndex((r) => r.id === ruleId);
    if (idx < 0) {
      throw new Error(`Rule ${ruleId} not found`);
    }
    const current = demoState.rules[idx];
    const nextIntegrationId = input.integrationId ?? current.integrationId;
    const nextIntegration = demoState.integrations.find(
      (i) => i.id === nextIntegrationId
    );
    const nextTemplateId =
      input.templateId !== undefined ? input.templateId : current.templateId;
    const nextTemplate = nextTemplateId
      ? demoState.templates.find((t) => t.id === nextTemplateId)
      : null;

    const updated: RoutingRuleItem = {
      ...current,
      ...(input.eventName !== undefined
        ? { eventName: input.eventName.trim() }
        : {}),
      ...(input.integrationId !== undefined
        ? {
            integrationId: input.integrationId,
            integrationName: nextIntegration?.name,
            channel: nextIntegration?.channel,
          }
        : {}),
      ...(input.templateId !== undefined
        ? {
            templateId: input.templateId,
            templateName: nextTemplate?.name ?? null,
          }
        : {}),
      ...(input.targetOverride !== undefined
        ? { targetOverride: input.targetOverride?.trim() || null }
        : {}),
      ...(input.condition !== undefined
        ? {
            condition:
              input.condition &&
              typeof input.condition === "object" &&
              !Array.isArray(input.condition) &&
              Object.keys(input.condition).length > 0
                ? input.condition
                : null,
          }
        : {}),
      ...(input.payloadTransform !== undefined
        ? { payloadTransform: input.payloadTransform?.trim() || null }
        : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      updatedAt: new Date().toISOString(),
    };
    demoState.rules[idx] = updated;
    return updated;
  }

  const patchBody: UpdateRoutingRuleInput = {
    ...(input.eventName !== undefined
      ? { eventName: input.eventName.trim() }
      : {}),
    ...(input.integrationId !== undefined
      ? { integrationId: input.integrationId }
      : {}),
    ...(input.templateId !== undefined ? { templateId: input.templateId } : {}),
    ...(input.targetOverride !== undefined
      ? { targetOverride: input.targetOverride?.trim() || null }
      : {}),
    ...(input.condition !== undefined ? { condition: input.condition } : {}),
    ...(input.payloadTransform !== undefined
      ? { payloadTransform: input.payloadTransform?.trim() || null }
      : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
  };

  return restRequest<RoutingRuleItem>({
    method: "PATCH",
    path: `/rules/${encodeURIComponent(ruleId)}`,
    workspaceId,
    body: patchBody,
  });
}

export async function deleteWorkspaceRule(
  workspaceId: string,
  ruleId: string,
  demoMode: boolean
): Promise<void> {
  if (demoMode) {
    demoState.rules = demoState.rules.filter((r) => r.id !== ruleId);
    return;
  }

  await restRequest<void>({
    method: "DELETE",
    path: `/rules/${encodeURIComponent(ruleId)}`,
    workspaceId,
  });
}

// ---------------------------------------------------------------------------
// Section 3: Event Schemas & Infer API
// ---------------------------------------------------------------------------

export async function fetchWorkspaceSchemas(
  workspaceId: string,
  demoMode: boolean
): Promise<EventSchemaItem[]> {
  if (demoMode) {
    return demoState.schemas.map((s) => ({ ...s, workspaceId }));
  }

  const payload = await restRequest<
    EventSchemaItem[] | { data?: EventSchemaItem[]; schemas?: EventSchemaItem[] }
  >({
    method: "GET",
    path: "/schemas",
    workspaceId,
  });
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.schemas)) return payload.schemas;
  return [];
}

export async function inferWorkspaceSchema(
  workspaceId: string,
  samplePayload: Record<string, unknown>,
  demoMode: boolean
): Promise<InferSchemaResponse> {
  if (demoMode) {
    return inferDraft07SchemaFromPayload(samplePayload);
  }

  return restRequest<InferSchemaResponse>({
    method: "POST",
    path: "/schemas/infer",
    workspaceId,
    body: { samplePayload },
  });
}

export async function upsertWorkspaceSchema(
  workspaceId: string,
  input: UpsertSchemaInput,
  demoMode: boolean
): Promise<EventSchemaItem> {
  if (demoMode) {
    const now = new Date().toISOString();
    const trimmedName = input.eventName.trim();
    const sample = input.samplePayload ?? {};
    const inferred = inferDraft07SchemaFromPayload(sample);
    const jsonSchema = input.jsonSchema ?? inferred.jsonSchema;
    const existingIdx = demoState.schemas.findIndex(
      (s) => s.eventName === trimmedName
    );

    // Extract dot-path variables from jsonSchema properties as well
    const varsFromSchema = new Set<string>(inferred.variables);
    function walkProps(node: unknown, prefix: string) {
      if (!node || typeof node !== "object") return;
      const props = (node as { properties?: Record<string, unknown> })
        .properties;
      if (!props || typeof props !== "object") return;
      for (const key of Object.keys(props)) {
        const nextPath = prefix ? `${prefix}.${key}` : key;
        varsFromSchema.add(nextPath);
        walkProps(props[key], nextPath);
      }
    }
    walkProps(jsonSchema, "");

    const record: EventSchemaItem = {
      id:
        existingIdx >= 0
          ? demoState.schemas[existingIdx].id
          : `sch_${makeUuid().slice(0, 8)}`,
      workspaceId,
      eventName: trimmedName,
      samplePayload: sample,
      jsonSchema,
      variables: Array.from(varsFromSchema).sort(),
      validationMode: input.validationMode ?? "DISABLED",
      createdAt:
        existingIdx >= 0 ? demoState.schemas[existingIdx].createdAt : now,
      updatedAt: now,
    };

    if (existingIdx >= 0) {
      demoState.schemas[existingIdx] = record;
    } else {
      demoState.schemas = [record, ...demoState.schemas];
    }
    return record;
  }

  return restRequest<EventSchemaItem>({
    method: "POST",
    path: "/schemas",
    workspaceId,
    body: {
      eventName: input.eventName.trim(),
      samplePayload: input.samplePayload ?? {},
      ...(input.jsonSchema !== undefined
        ? { jsonSchema: input.jsonSchema }
        : {}),
      ...(input.validationMode !== undefined
        ? { validationMode: input.validationMode }
        : {}),
    },
  });
}

export async function updateWorkspaceSchema(
  workspaceId: string,
  schemaId: string,
  input: UpdateSchemaInput,
  demoMode: boolean
): Promise<EventSchemaItem> {
  if (demoMode) {
    const idx = demoState.schemas.findIndex((s) => s.id === schemaId);
    if (idx < 0) throw new Error(`Schema ${schemaId} not found`);
    const existing = demoState.schemas[idx];
    const updated: EventSchemaItem = {
      ...existing,
      ...(input.samplePayload !== undefined
        ? { samplePayload: input.samplePayload }
        : {}),
      ...(input.jsonSchema !== undefined
        ? { jsonSchema: input.jsonSchema }
        : {}),
      ...(input.validationMode !== undefined
        ? { validationMode: input.validationMode }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    demoState.schemas[idx] = updated;
    return updated;
  }

  return restRequest<EventSchemaItem>({
    method: "PATCH",
    path: `/schemas/${encodeURIComponent(schemaId)}`,
    workspaceId,
    body: input,
  });
}

export async function deleteWorkspaceSchema(
  workspaceId: string,
  schemaId: string,
  demoMode: boolean
): Promise<void> {
  if (demoMode) {
    demoState.schemas = demoState.schemas.filter((s) => s.id !== schemaId);
    return;
  }

  await restRequest<void>({
    method: "DELETE",
    path: `/schemas/${encodeURIComponent(schemaId)}`,
    workspaceId,
  });
}

// ---------------------------------------------------------------------------
// Section 4: Inbound Gateways, API Keys & Webhook Signing Secret Rotation
// ---------------------------------------------------------------------------

export async function fetchInboundSources(
  workspaceId: string,
  demoMode: boolean
): Promise<InboundSourceItem[]> {
  if (demoMode) {
    return demoState.inboundSources.map((s) => ({ ...s, workspaceId }));
  }

  const payload = await restRequest<
    InboundSourceItem[] | { data?: InboundSourceItem[]; sources?: InboundSourceItem[] }
  >({
    method: "GET",
    path: "/inbound-sources",
    workspaceId,
  });
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.sources)) return payload.sources;
  return [];
}

export async function createInboundSource(
  workspaceId: string,
  input: CreateInboundSourceInput,
  demoMode: boolean
): Promise<InboundSourceItem> {
  if (demoMode) {
    const now = new Date().toISOString();
    const autoSlug = `${slugifyWorkspaceName(input.name)}-${makeHex(6)}`;
    const created: InboundSourceItem = {
      id: `src_${makeUuid().slice(0, 8)}`,
      workspaceId,
      name: input.name.trim(),
      sourceSlug: input.sourceSlug?.trim() || autoSlug,
      providerType: input.providerType,
      targetUrl: input.targetUrl.trim(),
      maxRatePerSec: input.maxRatePerSec ?? 10,
      isPaused: false,
      hasSigningSecret: Boolean(
        input.providerType !== "NONE" && input.signingSecret?.trim()
      ),
      bufferedCount: 0,
      events24h: 0,
      createdAt: now,
      updatedAt: now,
    };
    demoState.inboundSources = [created, ...demoState.inboundSources];
    return created;
  }

  return restRequest<InboundSourceItem>({
    method: "POST",
    path: "/inbound-sources",
    workspaceId,
    body: {
      name: input.name.trim(),
      ...(input.sourceSlug?.trim()
        ? { sourceSlug: input.sourceSlug.trim() }
        : {}),
      providerType: input.providerType,
      ...(input.signingSecret?.trim()
        ? { signingSecret: input.signingSecret.trim() }
        : {}),
      targetUrl: input.targetUrl.trim(),
      maxRatePerSec: input.maxRatePerSec ?? 10,
    },
  });
}

export async function pauseInboundSource(
  workspaceId: string,
  sourceId: string,
  demoMode: boolean
): Promise<InboundSourceItem> {
  if (demoMode) {
    const idx = demoState.inboundSources.findIndex((s) => s.id === sourceId);
    if (idx < 0) throw new Error(`Inbound source ${sourceId} not found`);
    const updated: InboundSourceItem = {
      ...demoState.inboundSources[idx],
      isPaused: true,
      updatedAt: new Date().toISOString(),
    };
    demoState.inboundSources[idx] = updated;
    return updated;
  }

  const resp = await restRequest<
    InboundSourceItem | { source: InboundSourceItem }
  >({
    method: "POST",
    path: `/inbound-sources/${encodeURIComponent(sourceId)}/pause`,
    workspaceId,
  });
  return "source" in resp ? resp.source : resp;
}

export async function resumeInboundSource(
  workspaceId: string,
  sourceId: string,
  demoMode: boolean
): Promise<ResumeInboundSourceResponse> {
  if (demoMode) {
    const idx = demoState.inboundSources.findIndex((s) => s.id === sourceId);
    if (idx < 0) throw new Error(`Inbound source ${sourceId} not found`);
    const prevBuffered = demoState.inboundSources[idx].bufferedCount ?? 0;
    const updated: InboundSourceItem = {
      ...demoState.inboundSources[idx],
      isPaused: false,
      bufferedCount: 0,
      updatedAt: new Date().toISOString(),
    };
    demoState.inboundSources[idx] = updated;
    return {
      source: updated,
      resumedDeliveriesCount: prevBuffered,
    };
  }

  const resp = await restRequest<
    ResumeInboundSourceResponse | InboundSourceItem
  >({
    method: "POST",
    path: `/inbound-sources/${encodeURIComponent(sourceId)}/resume`,
    workspaceId,
  });

  if ("source" in resp) {
    return resp;
  }
  return { source: resp, resumedDeliveriesCount: 0 };
}

export async function deleteInboundSource(
  workspaceId: string,
  sourceId: string,
  demoMode: boolean
): Promise<void> {
  if (demoMode) {
    demoState.inboundSources = demoState.inboundSources.filter(
      (s) => s.id !== sourceId
    );
    return;
  }

  await restRequest<void>({
    method: "DELETE",
    path: `/inbound-sources/${encodeURIComponent(sourceId)}`,
    workspaceId,
  });
}

export async function fetchWorkspaceApiKeys(
  workspaceId: string,
  demoMode: boolean
): Promise<ApiKeyItem[]> {
  if (demoMode) {
    return demoState.apiKeys.map((k) => ({ ...k, workspaceId }));
  }

  return getPersistedLiveApiKeys(workspaceId);
}

export async function createWorkspaceApiKey(
  workspaceId: string,
  name: string,
  demoMode: boolean
): Promise<CreatedApiKeyResponse> {
  if (demoMode) {
    const now = new Date().toISOString();
    const rawHex = makeHex(48);
    const fullKey = `kmq_live_${rawHex}`;
    const id = `key_${makeUuid().slice(0, 8)}`;

    demoState.apiKeys = [
      {
        id,
        workspaceId,
        name: name.trim(),
        keyPrefix: `kmq_live_${rawHex.slice(0, 4)}••••••••••${rawHex.slice(-4)}`,
        lastUsedAt: null,
        revokedAt: null,
        createdAt: now,
      },
      ...demoState.apiKeys,
    ];

    return {
      id,
      workspaceId,
      name: name.trim(),
      apiKey: fullKey,
      createdAt: now,
    };
  }

  const created = await restRequest<CreatedApiKeyResponse>({
    method: "POST",
    path: `/workspaces/${encodeURIComponent(workspaceId)}/api-keys`,
    workspaceId,
    body: { name: name.trim() },
  });
  if (created.apiKey?.startsWith("kmq_live_")) {
    setCachedWorkspaceApiKey(workspaceId, created.apiKey, created.id);
    recordMintedLiveApiKey(created);
  }
  return created;
}

export async function revokeWorkspaceApiKey(
  workspaceId: string,
  keyId: string,
  demoMode: boolean
): Promise<void> {
  if (demoMode) {
    demoState.apiKeys = demoState.apiKeys.filter((k) => k.id !== keyId);
    return;
  }

  // Server-side delete purges the `apikey:{sha256}` Redis entry immediately.
  await restRequest<void>({
    method: "DELETE",
    path: `/workspaces/${encodeURIComponent(workspaceId)}/api-keys/${encodeURIComponent(keyId)}`,
    workspaceId,
  });
  clearCachedWorkspaceApiKey(workspaceId, keyId);
  savePersistedLiveApiKeys(
    workspaceId,
    getPersistedLiveApiKeys(workspaceId).filter((k) => k.id !== keyId)
  );
}

export async function rotateWorkspaceWebhookSecret(
  workspaceId: string,
  demoMode: boolean,
  gracePeriodHours: number = 24
): Promise<RotatedWebhookSecretResponse> {
  if (demoMode) {
    return {
      id: workspaceId,
      webhookSigningSecret: `whsec_${makeHex(64)}`,
      updatedAt: new Date().toISOString(),
    };
  }

  const rotated = await restRequest<RotatedWebhookSecretResponse>({
    method: "POST",
    path: `/workspaces/${encodeURIComponent(workspaceId)}/rotate-secret`,
    workspaceId,
    body: { gracePeriodHours },
  });
  patchPersistedLiveWorkspaceEverywhere(workspaceId, {
    webhookSigningSecret: rotated.webhookSigningSecret,
    updatedAt: rotated.updatedAt,
  });
  return rotated;
}

// ---------------------------------------------------------------------------
// Section 5: Workspace Settings & RBAC Team Members API
// ---------------------------------------------------------------------------

export async function getWorkspaceDetails(
  workspaceId: string,
  demoMode: boolean,
  fallback?: WorkspaceSummary | null
): Promise<WorkspaceDetails> {
  const withDefaults = (ws: Partial<WorkspaceSummary>): WorkspaceDetails => {
    const plan = resolveWorkspacePlan(ws.plan ?? fallback?.plan);
    const spec = PLAN_SPECIFICATIONS[plan];
    const billingMode: BillingMode =
      ws.billingMode ?? (demoMode ? "self-hosted" : fallback?.billingMode ?? "self-hosted");
    return {
      id: workspaceId,
      name: ws.name ?? fallback?.name ?? "",
      slug: ws.slug ?? fallback?.slug ?? "",
      role: ws.role ?? fallback?.role ?? "VIEWER",
      createdAt: ws.createdAt ?? fallback?.createdAt ?? "",
      updatedAt: ws.updatedAt ?? fallback?.updatedAt ?? "",
      plan,
      billingMode,
      canSelfManagePlan: false,
      monthlyDeliveries: billingMode === "cloud" ? (ws.monthlyDeliveries ?? 0) : 0,
      ...(ws.monthlyDeliveriesUsed !== undefined
        ? { monthlyDeliveriesUsed: ws.monthlyDeliveriesUsed }
        : {}),
      ...(ws.quotaState !== undefined ? { quotaState: ws.quotaState } : {}),
      ...(ws.overageCount !== undefined
        ? { overageCount: ws.overageCount }
        : {}),
      retentionDays: ws.retentionDays ?? fallback?.retentionDays ?? (billingMode === "cloud" ? spec.retentionDays : 30),
      rateLimitPerMinute: ws.rateLimitPerMinute ?? fallback?.rateLimitPerMinute ?? 0,
    };
  };

  if (demoMode) return withDefaults({});

  const remote = await restRequest<Partial<WorkspaceSummary>>({
    path: `/workspaces/${encodeURIComponent(workspaceId)}`,
    workspaceId,
  });
  const exchangedCloudRole = isCloudMode ? getCachedCoreRole(workspaceId) : null;
  // Cloud mode: plan, quota, and RBAC role are owned by the control plane, not by Core.
  return withDefaults(
    isCloudMode && fallback
      ? {
          ...remote,
          ...fallback,
          name: remote.name ?? fallback.name,
          rateLimitPerMinute: remote.rateLimitPerMinute,
          ...(exchangedCloudRole !== null
            ? { role: mapCloudRoleToWorkspaceRole(exchangedCloudRole) }
            : {}),
          id: workspaceId,
        }
      : remote
  );
}

export async function updateWorkspaceSettings(
  workspaceId: string,
  input: UpdateWorkspaceInput,
  demoMode: boolean
): Promise<Partial<WorkspaceSummary>> {
  const body: UpdateWorkspaceInput = {
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(input.alertWebhookUrl !== undefined ? { alertWebhookUrl: input.alertWebhookUrl } : {}),
    ...(input.dlqAlertsEnabled !== undefined ? { dlqAlertsEnabled: input.dlqAlertsEnabled } : {}),
  };
  if (demoMode) return { id: workspaceId, ...body, updatedAt: new Date().toISOString() };

  const updated = await restRequest<Partial<WorkspaceSummary>>({
    method: "PATCH",
    path: `/workspaces/${encodeURIComponent(workspaceId)}`,
    workspaceId,
    body,
  });
  patchPersistedLiveWorkspaceEverywhere(workspaceId, updated);
  return updated;
}

function memberRequestTarget(workspaceId: string, memberId?: string) {
  const id = isCloudMode ? getCloudWorkspaceId(workspaceId) : workspaceId;
  if (!id) throw new Error("No Cloud workspace is selected");
  return {
    api: isCloudMode ? "cloud" as const : "core" as const,
    path: `/workspaces/${encodeURIComponent(id)}/members${memberId ? `/${encodeURIComponent(memberId)}` : ""}`,
    workspaceId,
  };
}

export async function fetchWorkspaceMembers(
  workspaceId: string,
  demoMode: boolean,
  currentUser?: AuthUser | null
): Promise<WorkspaceMemberItem[]> {
  if (demoMode) {
    return demoState.members.map((m) => ({ ...m, workspaceId }));
  }

  const rows = await restRequest<Array<Record<string, unknown>>>({
    ...memberRequestTarget(workspaceId),
  });
  return rows.map((r) => toWorkspaceMemberItem(r, workspaceId));
}

function toWorkspaceMemberItem(
  r: Record<string, unknown>,
  workspaceId: string
): WorkspaceMemberItem {
  const user =
    typeof r.user === "object" && r.user !== null
      ? (r.user as Record<string, unknown>)
      : {};
  const str = (v: unknown): string | null =>
    typeof v === "string" && v ? v : null;
  const email = str(r.email) ?? str(user.email) ?? "";
  return {
    id: String(r.id),
    userId: str(r.userId) ?? str(user.id) ?? String(r.id),
    workspaceId,
    email,
    fullName: str(r.fullName) ?? str(user.fullName) ?? email.split("@")[0],
    role:
      r.role === "OWNER" || r.role === "ADMIN" || r.role === "VIEWER"
        ? r.role
        : "VIEWER",
    createdAt: str(r.createdAt) ?? new Date().toISOString(),
  };
}

export async function inviteWorkspaceMember(
  workspaceId: string,
  input: InviteWorkspaceMemberInput,
  demoMode: boolean
): Promise<WorkspaceMemberItem> {
  if (demoMode) {
    const email = input.email.trim().toLowerCase();
    const existing = demoState.members.find(
      (m) => m.email.toLowerCase() === email
    );
    if (existing) {
      throw new KestrelRestError({
        status: 409,
        type: "https://errors.kestrelmq.dev/conflict",
        title: "Conflict",
        detail: `Operator ${email} is already a member of this workspace.`,
        instance: `/v1/workspaces/${workspaceId}/members`,
      });
    }

    const nameGuess = email
      .split("@")[0]
      .split(/[._-]+/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");

    const created: WorkspaceMemberItem = {
      id: `mem_${makeUuid().slice(0, 8)}`,
      userId: `usr_${makeUuid().slice(0, 8)}`,
      workspaceId,
      email,
      fullName: nameGuess || email,
      role: input.role,
      lastActiveLabel: "invited just now",
      createdAt: new Date().toISOString(),
    };
    demoState.members = [...demoState.members, created];
    return created;
  }

  const resp = await restRequest<Record<string, unknown>>({
    method: "POST",
    ...memberRequestTarget(workspaceId),
    body: {
      email: input.email.trim(),
      role: isCloudMode && input.role === "VIEWER" ? "MEMBER" : input.role,
    },
  });

  const nestedUser =
    typeof resp.user === "object" && resp.user !== null
      ? (resp.user as Record<string, unknown>)
      : null;
  const email =
    (typeof resp.email === "string" ? resp.email : null) ??
    (typeof nestedUser?.email === "string" ? nestedUser.email : null) ??
    input.email.trim();
  const fullName =
    (typeof resp.fullName === "string" ? resp.fullName : null) ??
    (typeof nestedUser?.fullName === "string" ? nestedUser.fullName : null) ??
    email.split("@")[0];
  const userId =
    (typeof resp.userId === "string" ? resp.userId : null) ??
    (typeof nestedUser?.id === "string" ? nestedUser.id : null) ??
    makeUuid();

  const createdMember: WorkspaceMemberItem = {
    id: typeof resp.id === "string" ? resp.id : userId,
    userId,
    workspaceId,
    email,
    fullName,
    role:
      resp.role === "OWNER" || resp.role === "ADMIN" || resp.role === "VIEWER"
        ? resp.role
        : input.role,
    lastActiveLabel: "just added",
    createdAt:
      typeof resp.createdAt === "string"
        ? resp.createdAt
        : new Date().toISOString(),
  };

  return createdMember;
}

export async function changeWorkspaceMemberRole(
  workspaceId: string,
  member: WorkspaceMemberItem,
  role: WorkspaceRole,
  demoMode: boolean
): Promise<WorkspaceMemberItem> {
  if (demoMode) {
    const idx = demoState.members.findIndex((m) => m.id === member.id);
    if (idx >= 0) {
      demoState.members[idx] = { ...demoState.members[idx], role };
      return demoState.members[idx];
    }
    return { ...member, role };
  }

  const resp = await restRequest<Record<string, unknown>>({
    method: "PATCH",
    ...memberRequestTarget(workspaceId, member.id),
    body: { role: isCloudMode && role === "VIEWER" ? "MEMBER" : role },
  });
  const updated: WorkspaceMemberItem = {
    ...member,
    role:
      resp.role === "OWNER" || resp.role === "ADMIN" || resp.role === "VIEWER"
        ? resp.role
        : role,
  };
  return updated;
}

export async function removeWorkspaceMember(
  workspaceId: string,
  member: WorkspaceMemberItem,
  demoMode: boolean
): Promise<void> {
  if (demoMode) {
    demoState.members = demoState.members.filter((m) => m.id !== member.id);
    return;
  }

  await restRequest<void>({
    method: "DELETE",
    ...memberRequestTarget(workspaceId, member.id),
  });
}

// ---------------------------------------------------------------------------
// Alerts & Notifications
// ---------------------------------------------------------------------------

export interface AlertSettings {
  alertWebhookUrl: string | null;
  dlqAlertsEnabled: boolean;
  /** Cloud mode only; self-hosted Core has no quotas. */
  quotaAlertsEnabled?: boolean;
}

/** Cloud mode is served by the control plane, which mirrors DLQ settings to Core. */
export interface AlertScope {
  workspaceId: string;
  cloudWorkspaceId: string | null;
}

function alertRequestTarget(
  scope: AlertScope,
  cloudSuffix: string,
  coreSuffix: string
): Pick<RestRequestOptions, "api" | "path" | "workspaceId"> {
  if (!isCloudMode) {
    return {
      path: `/workspaces/${encodeURIComponent(scope.workspaceId)}${coreSuffix}`,
      workspaceId: scope.workspaceId,
    };
  }
  if (!scope.cloudWorkspaceId) {
    throw new Error("No Cloud workspace is selected");
  }
  return {
    api: "cloud",
    path: `/workspaces/${encodeURIComponent(scope.cloudWorkspaceId)}/alerts${cloudSuffix}`,
  };
}

function toAlertSettings(raw: Partial<AlertSettings>): AlertSettings {
  return {
    alertWebhookUrl: raw.alertWebhookUrl ?? null,
    dlqAlertsEnabled: raw.dlqAlertsEnabled ?? true,
    ...(isCloudMode
      ? { quotaAlertsEnabled: raw.quotaAlertsEnabled ?? true }
      : {}),
  };
}

export async function fetchAlertSettings(
  scope: AlertScope
): Promise<AlertSettings> {
  return toAlertSettings(
    await restRequest<Partial<AlertSettings>>(alertRequestTarget(scope, "", ""))
  );
}

export async function updateAlertSettings(
  scope: AlertScope,
  input: AlertSettings
): Promise<AlertSettings> {
  return toAlertSettings(
    await restRequest<Partial<AlertSettings>>({
      ...alertRequestTarget(scope, "", ""),
      method: "PATCH",
      body: input,
    })
  );
}

/** Queues a test message to the saved webhook URL. */
export async function sendTestAlert(scope: AlertScope): Promise<void> {
  await restRequest<{ queued: boolean }>({
    ...alertRequestTarget(scope, "/test", "/alerts/test"),
    method: "POST",
  });
}

export function replayFailedDeliveries(workspaceId: string) {
  return restRequest<{ accepted: number }>({
    method: "POST",
    path: "/deliveries/replay-failed",
    viaDashboard: true,
    workspaceId,
    body: {},
  });
}
