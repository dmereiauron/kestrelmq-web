"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  fetchAlertSettings,
  sendTestAlert,
  updateAlertSettings,
  type AlertScope,
  type AlertSettings,
} from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";
import {
  useKestrelMutation,
  useKestrelQuery,
} from "@/lib/queries/problem";

const DEMO_SETTINGS: AlertSettings = {
  alertWebhookUrl: null,
  dlqAlertsEnabled: true,
};

/** Alert destination for the active workspace. Demo Mode keeps edits in the query cache. */
export function useAlertSettings(canManage: boolean) {
  const { activeWorkspace, isDemoMode, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const scope: AlertScope = {
    workspaceId: activeWorkspace?.id ?? "",
    cloudWorkspaceId: activeWorkspace?.cloudWorkspaceId ?? null,
  };
  const queryKey = ["alert-settings", scope.workspaceId, isDemoMode] as const;
  const instance = `/v1/workspaces/${scope.workspaceId}`;

  const query = useKestrelQuery<AlertSettings>(
    {
      queryKey,
      queryFn: () =>
        isDemoMode
          ? Promise.resolve(DEMO_SETTINGS)
          : fetchAlertSettings(scope),
      enabled: canManage && Boolean(scope.workspaceId) && !isLoading,
      ...(isDemoMode ? { staleTime: Infinity } : {}),
    },
    instance
  );

  const save = useKestrelMutation({
    mutationFn: (input: AlertSettings) =>
      isDemoMode
        ? Promise.resolve(input)
        : updateAlertSettings(scope, input),
    instance,
    onSuccess: (updated) => queryClient.setQueryData(queryKey, updated),
  });

  const test = useKestrelMutation({
    mutationFn: () =>
      isDemoMode ? Promise.resolve() : sendTestAlert(scope),
    instance: `${instance}/alerts/test`,
  });

  return { query, save, test, workspaceId: scope.workspaceId };
}
