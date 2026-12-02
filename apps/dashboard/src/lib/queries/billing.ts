import { useQuery } from "@tanstack/react-query";
import { fetchCloudBilling, type CloudBillingState } from "@kestrelmq/api-client";
import { isCloudMode } from "@/config/deployment";
import { useAuth } from "@/lib/auth-context";

export const cloudBillingKey = (cloudWorkspaceId: string | null) =>
  ["cloud-billing", cloudWorkspaceId] as const;

/** Monthly usage for the active Cloud workspace; idle in self-hosted and Demo Mode. */
export function useCloudBillingQuery() {
  const { activeWorkspace, isDemoMode } = useAuth();
  const cloudWorkspaceId = activeWorkspace?.cloudWorkspaceId ?? null;

  return useQuery<CloudBillingState>({
    queryKey: cloudBillingKey(cloudWorkspaceId),
    queryFn: () => fetchCloudBilling(cloudWorkspaceId as string),
    enabled: isCloudMode && Boolean(cloudWorkspaceId) && !isDemoMode,
  });
}
