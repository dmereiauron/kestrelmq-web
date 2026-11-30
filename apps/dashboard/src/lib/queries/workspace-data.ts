"use client";

import * as React from "react";
import { queryOptions } from "@tanstack/react-query";
import {
  changeWorkspaceMemberRole,
  createInboundSource,
  createWorkspaceApiKey,
  createWorkspaceIntegration,
  createWorkspaceRule,
  createWorkspaceTemplate,
  deleteInboundSource,
  deleteWorkspaceIntegration,
  deleteWorkspaceRule,
  deleteWorkspaceSchema,
  fetchInboundSources,
  fetchWorkspaceApiKeys,
  fetchWorkspaceIntegrations,
  fetchWorkspaceMembers,
  fetchWorkspaceRules,
  fetchWorkspaceSchemas,
  fetchWorkspaceTemplates,
  getWorkspaceDetails,
  inferWorkspaceSchema,
  inviteWorkspaceMember,
  pauseInboundSource,
  removeWorkspaceMember,
  resumeInboundSource,
  revokeWorkspaceApiKey,
  rotateWorkspaceWebhookSecret,
  testWorkspaceIntegration,
  updateWorkspaceRule,
  updateWorkspaceSettings,
  upsertWorkspaceSchema,
  type CreateInboundSourceInput,
  type CreateIntegrationInput,
  type CreateRoutingRuleInput,
  type CreateTemplateInput,
  type InviteWorkspaceMemberInput,
  type UpdateRoutingRuleInput,
  type UpdateWorkspaceInput,
  type UpsertSchemaInput,
  type WorkspaceMemberItem,
  type WorkspaceRole,
} from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";
import { kestrelKeys } from "./keys";
import { useKestrelMutation, useKestrelQuery } from "./problem";
import { useKestrelScope, type KestrelScope } from "./use-kestrel-scope";

// ---------------------------------------------------------------------------
// Query options (shared by hooks, prefetching and typed cache access)
// ---------------------------------------------------------------------------

export const rulesOptions = (s: KestrelScope, enabled = true) =>
  queryOptions({
    queryKey: kestrelKeys.rules.list(s.workspaceId, s.isDemo),
    queryFn: () => fetchWorkspaceRules(s.accessToken, s.workspaceId!, s.isDemo),
    enabled: s.enabled && enabled,
  });

export const integrationsOptions = (s: KestrelScope) =>
  queryOptions({
    queryKey: kestrelKeys.integrations.list(s.workspaceId, s.isDemo),
    queryFn: () =>
      fetchWorkspaceIntegrations(s.accessToken, s.workspaceId!, s.isDemo),
    enabled: s.enabled,
  });

export const templatesOptions = (s: KestrelScope) =>
  queryOptions({
    queryKey: kestrelKeys.templates.list(s.workspaceId, s.isDemo),
    queryFn: () =>
      fetchWorkspaceTemplates(s.accessToken, s.workspaceId!, s.isDemo),
    enabled: s.enabled,
  });

export const schemasOptions = (s: KestrelScope, enabled = true) =>
  queryOptions({
    queryKey: kestrelKeys.schemas.list(s.workspaceId, s.isDemo),
    queryFn: () =>
      fetchWorkspaceSchemas(s.accessToken, s.workspaceId!, s.isDemo),
    enabled: s.enabled && enabled,
  });

export const inboundSourcesOptions = (s: KestrelScope) =>
  queryOptions({
    queryKey: kestrelKeys.inbound.list(s.workspaceId, s.isDemo),
    queryFn: () => fetchInboundSources(s.accessToken, s.workspaceId!, s.isDemo),
    enabled: s.enabled,
  });

export const apiKeysOptions = (s: KestrelScope) =>
  queryOptions({
    queryKey: kestrelKeys.keys.list(s.workspaceId, s.isDemo),
    queryFn: () =>
      fetchWorkspaceApiKeys(s.accessToken, s.workspaceId!, s.isDemo),
    enabled: s.enabled,
  });

export const membersOptions = (s: KestrelScope) =>
  queryOptions({
    queryKey: kestrelKeys.members.list(s.workspaceId, s.isDemo),
    queryFn: () =>
      fetchWorkspaceMembers(s.accessToken, s.workspaceId!, s.isDemo, s.user),
    enabled: s.enabled,
  });

// ---------------------------------------------------------------------------
// Query hooks — each returns the query result plus a normalized `problemError`
// ---------------------------------------------------------------------------

export function useRulesQuery({ enabled = true } = {}) {
  return useKestrelQuery(rulesOptions(useKestrelScope(), enabled), "/v1/rules");
}

export function useIntegrationsQuery() {
  return useKestrelQuery(
    integrationsOptions(useKestrelScope()),
    "/v1/integrations"
  );
}

export function useTemplatesQuery() {
  return useKestrelQuery(
    templatesOptions(useKestrelScope()),
    "/v1/templates"
  );
}

export function useSchemasQuery({ enabled = true } = {}) {
  return useKestrelQuery(
    schemasOptions(useKestrelScope(), enabled),
    "/v1/schemas"
  );
}

export function useInboundSourcesQuery() {
  return useKestrelQuery(
    inboundSourcesOptions(useKestrelScope()),
    "/v1/inbound-sources"
  );
}

export function useApiKeysQuery() {
  const scope = useKestrelScope();
  return useKestrelQuery(
    apiKeysOptions(scope),
    `/v1/workspaces/${scope.workspaceId}/api-keys`
  );
}

export function useWorkspaceDetailsQuery() {
  const scope = useKestrelScope();
  const { activeWorkspace, patchActiveWorkspace } = useAuth();
  const query = useKestrelQuery(
    queryOptions({
      queryKey: kestrelKeys.workspace.detail(scope.workspaceId, scope.isDemo),
      queryFn: () =>
        getWorkspaceDetails(
          scope.accessToken,
          scope.workspaceId!,
          scope.isDemo,
          activeWorkspace
        ),
      enabled: scope.enabled,
    }),
    `/v1/workspaces/${scope.workspaceId}`
  );

  // Sync plan/billing details into AuthProvider (sidebar quota badge etc.).
  const d = query.data;
  React.useEffect(() => {
    if (!d || !activeWorkspace || d.id !== activeWorkspace.id) return;
    if (
      activeWorkspace.plan === d.plan &&
      activeWorkspace.billingMode === d.billingMode &&
      activeWorkspace.canSelfManagePlan === d.canSelfManagePlan &&
      activeWorkspace.rateLimitPerMinute === d.rateLimitPerMinute &&
      activeWorkspace.retentionDays === d.retentionDays &&
      activeWorkspace.monthlyDeliveries === d.monthlyDeliveries
    )
      return;
    patchActiveWorkspace({
      id: d.id,
      plan: d.plan,
      billingMode: d.billingMode,
      canSelfManagePlan: d.canSelfManagePlan,
      rateLimitPerMinute: d.rateLimitPerMinute,
      retentionDays: d.retentionDays,
      monthlyDeliveries: d.monthlyDeliveries,
    });
  }, [d, activeWorkspace, patchActiveWorkspace]);

  return query;
}

export function useMembersQuery() {
  const scope = useKestrelScope();
  return useKestrelQuery(
    membersOptions(scope),
    `/v1/workspaces/${scope.workspaceId}/members`
  );
}

// ---------------------------------------------------------------------------
// Mutation hooks — failures toast automatically and expose `problemError`
// ---------------------------------------------------------------------------

/** Binds workspace context for a mutation; throws if none is selected. */
function definedEntries<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  ) as Partial<T>;
}

function useMutationContext() {
  const { accessToken, workspaceId, isDemo } = useKestrelScope();
  return {
    workspaceId,
    isDemo,
    run<T>(fn: (accessToken: string | null, workspaceId: string) => Promise<T>) {
      if (!workspaceId) {
        throw new Error("No active workspace selected.");
      }
      return fn(accessToken, workspaceId);
    },
  };
}

// Rules, integrations & templates

export function useCreateTemplate() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (input: CreateTemplateInput) =>
      c.run((token, ws) =>
        createWorkspaceTemplate(token, ws, input, c.isDemo)
      ),
    instance: "/v1/templates",
    invalidates: [kestrelKeys.templates.all(c.workspaceId, c.isDemo)],
  });
}

export function useCreateRule() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (input: CreateRoutingRuleInput) =>
      c.run((token, ws) => createWorkspaceRule(token, ws, input, c.isDemo)),
    instance: "/v1/rules",
    invalidates: [kestrelKeys.rules.all(c.workspaceId, c.isDemo)],
  });
}

export function useUpdateRule() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (v: { ruleId: string; patch: UpdateRoutingRuleInput }) =>
      c.run((token, ws) =>
        updateWorkspaceRule(token, ws, v.ruleId, v.patch, c.isDemo)
      ),
    instance: (v) => `/v1/rules/${v.ruleId}`,
    invalidates: [kestrelKeys.rules.all(c.workspaceId, c.isDemo)],
  });
}

export function useDeleteRule() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (ruleId: string) =>
      c.run((token, ws) => deleteWorkspaceRule(token, ws, ruleId, c.isDemo)),
    instance: (ruleId) => `/v1/rules/${ruleId}`,
    invalidates: [kestrelKeys.rules.all(c.workspaceId, c.isDemo)],
  });
}

export function useCreateIntegration() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (input: CreateIntegrationInput) =>
      c.run((token, ws) =>
        createWorkspaceIntegration(token, ws, input, c.isDemo)
      ),
    instance: "/v1/integrations",
    invalidates: [kestrelKeys.integrations.all(c.workspaceId, c.isDemo)],
  });
}

export function useTestIntegration() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (v: { integrationId: string; target?: string }) =>
      c.run((token, ws) =>
        testWorkspaceIntegration(token, ws, v.integrationId, v.target, c.isDemo)
      ),
    instance: (v) => `/v1/integrations/${v.integrationId}/test`,
  });
}

export function useDeleteIntegration() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (integrationId: string) =>
      c.run((token, ws) =>
        deleteWorkspaceIntegration(token, ws, integrationId, c.isDemo)
      ),
    instance: (integrationId) => `/v1/integrations/${integrationId}`,
    invalidates: [
      kestrelKeys.integrations.all(c.workspaceId, c.isDemo),
      kestrelKeys.rules.all(c.workspaceId, c.isDemo),
    ],
  });
}

// Schemas

export function useInferSchema() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (samplePayload: Record<string, unknown>) =>
      c.run((token, ws) =>
        inferWorkspaceSchema(token, ws, samplePayload, c.isDemo)
      ),
    instance: "/v1/schemas/infer",
  });
}

export function useUpsertSchema() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (input: UpsertSchemaInput) =>
      c.run((token, ws) => upsertWorkspaceSchema(token, ws, input, c.isDemo)),
    instance: "/v1/schemas",
    invalidates: [kestrelKeys.schemas.all(c.workspaceId, c.isDemo)],
  });
}

export function useDeleteSchema() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (schemaId: string) =>
      c.run((token, ws) => deleteWorkspaceSchema(token, ws, schemaId, c.isDemo)),
    instance: (schemaId) => `/v1/schemas/${schemaId}`,
    invalidates: [kestrelKeys.schemas.all(c.workspaceId, c.isDemo)],
  });
}

// Inbound gateways & API keys

export function useCreateInboundSource() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (input: CreateInboundSourceInput) =>
      c.run((token, ws) => createInboundSource(token, ws, input, c.isDemo)),
    instance: "/v1/inbound-sources",
    invalidates: [kestrelKeys.inbound.all(c.workspaceId, c.isDemo)],
  });
}

export function useToggleInboundSourcePause() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (source: { id: string; isPaused: boolean }) =>
      c.run(async (token, ws) => {
        if (source.isPaused) {
          const res = await resumeInboundSource(token, ws, source.id, c.isDemo);
          return { action: "resumed" as const, ...res };
        }
        const updated = await pauseInboundSource(token, ws, source.id, c.isDemo);
        return {
          action: "paused" as const,
          source: updated,
          resumedDeliveriesCount: 0,
        };
      }),
    instance: (source) => `/v1/inbound-sources/${source.id}`,
    invalidates: [kestrelKeys.inbound.all(c.workspaceId, c.isDemo)],
  });
}

export function useDeleteInboundSource() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (sourceId: string) =>
      c.run((token, ws) => deleteInboundSource(token, ws, sourceId, c.isDemo)),
    instance: (sourceId) => `/v1/inbound-sources/${sourceId}`,
    invalidates: [kestrelKeys.inbound.all(c.workspaceId, c.isDemo)],
  });
}

export function useCreateApiKey() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (name: string) =>
      c.run((token, ws) => createWorkspaceApiKey(token, ws, name, c.isDemo)),
    instance: `/v1/workspaces/${c.workspaceId}/api-keys`,
    invalidates: [kestrelKeys.keys.all(c.workspaceId, c.isDemo)],
  });
}

export function useRevokeApiKey() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (keyId: string) =>
      c.run((token, ws) => revokeWorkspaceApiKey(token, ws, keyId, c.isDemo)),
    instance: (keyId) => `/v1/workspaces/${c.workspaceId}/api-keys/${keyId}`,
    invalidates: [kestrelKeys.keys.all(c.workspaceId, c.isDemo)],
  });
}

export function useRotateWebhookSecret() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: () =>
      c.run((token, ws) => rotateWorkspaceWebhookSecret(token, ws, c.isDemo)),
    instance: `/v1/workspaces/${c.workspaceId}/rotate-secret`,
  });
}

// Settings & members

export function useUpdateWorkspaceSettings() {
  const c = useMutationContext();
  const { patchActiveWorkspace } = useAuth();
  return useKestrelMutation({
    mutationFn: (input: UpdateWorkspaceInput) =>
      c.run((token, ws) => updateWorkspaceSettings(token, ws, input, c.isDemo)),
    instance: `/v1/workspaces/${c.workspaceId}`,
    // Sync the active workspace in AuthProvider so the sidebar quota badge,
    // plan label and settings form reflect the change without a reload.
    onSuccess: (updated, input) => {
      if (!c.workspaceId) return;
      patchActiveWorkspace({
        id: c.workspaceId,
        ...(input.name ? { name: input.name } : {}),
        ...(input.slug ? { slug: input.slug } : {}),
        ...(input.plan ? { plan: input.plan } : {}),
        ...definedEntries(updated),
        updatedAt: updated.updatedAt ?? new Date().toISOString(),
      });
    },
  });
}

export function useInviteMember() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (input: InviteWorkspaceMemberInput) =>
      c.run((token, ws) => inviteWorkspaceMember(token, ws, input, c.isDemo)),
    instance: `/v1/workspaces/${c.workspaceId}/members`,
    invalidates: [kestrelKeys.members.all(c.workspaceId, c.isDemo)],
  });
}

export function useChangeMemberRole() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (v: { member: WorkspaceMemberItem; role: WorkspaceRole }) =>
      c.run((token, ws) =>
        changeWorkspaceMemberRole(token, ws, v.member, v.role, c.isDemo)
      ),
    instance: (v) => `/v1/workspaces/${c.workspaceId}/members/${v.member.userId}`,
    invalidates: [kestrelKeys.members.all(c.workspaceId, c.isDemo)],
  });
}

export function useRemoveMember() {
  const c = useMutationContext();
  return useKestrelMutation({
    mutationFn: (member: WorkspaceMemberItem) =>
      c.run((token, ws) => removeWorkspaceMember(token, ws, member, c.isDemo)),
    instance: (member) =>
      `/v1/workspaces/${c.workspaceId}/members/${member.userId}`,
    invalidates: [kestrelKeys.members.all(c.workspaceId, c.isDemo)],
  });
}
