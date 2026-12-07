"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  fetchAlertSettings,
  normalizeProblemError,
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

  const query = useKestrelQuery<AlertSettings | null>(
    {
      queryKey,
      queryFn: async () => {
        if (isDemoMode) return DEMO_SETTINGS;
        try {
          return await fetchAlertSettings(scope);
        } catch (error) {
          // Negative capability cache for older builds: no retries or focus/remount storms.
          if (normalizeProblemError(error, instance).problem.status === 404) return null;
          throw error;
        }
      },
      retry: (count, error) => normalizeProblemError(error, instance).problem.status >= 500 && count < 2,
      staleTime: (query) => query.state.data === null || isDemoMode ? Infinity : 30_000,
      gcTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      enabled: canManage && Boolean(scope.workspaceId) && !isLoading,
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
