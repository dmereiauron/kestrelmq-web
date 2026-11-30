"use client";

import { useAuth } from "@/lib/auth-context";

/**
 * Query scope shared by all hooks: active workspace + Demo Mode. Queries stay
 * disabled until session hydration finishes and a workspace is resolved.
 */
export function useKestrelScope() {
  const { accessToken, activeWorkspace, isDemoMode, isLoading, kestrel, user } =
    useAuth();
  const workspaceId = activeWorkspace?.id ?? null;
  return {
    accessToken,
    kestrel,
    user,
    workspaceId,
    isDemo: isDemoMode,
    enabled: Boolean(workspaceId) && !isLoading,
  };
}

export type KestrelScope = ReturnType<typeof useKestrelScope>;
