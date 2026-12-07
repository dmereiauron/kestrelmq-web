import {
  fetchCloudSession,
  fetchCurrentUser,
  hasCloudSessionToken,
  isCloudAvailable,
  isCloudMode,
  refreshSession,
} from "@kestrelmq/api-client";
import type { SessionStatus } from "@kestrelmq/ui/lib/session-bridge";

export async function validateDashboardSession(): Promise<SessionStatus> {
  try {
    if (isCloudMode) {
      if (!isCloudAvailable || !hasCloudSessionToken()) return false;
      await fetchCloudSession();
    } else {
      try {
        await fetchCurrentUser();
      } catch (error) {
        if ((error as { status?: number }).status !== 401) throw error;
        await refreshSession();
        await fetchCurrentUser();
      }
    }
    return true;
  } catch (error) {
    // Offline/5xx must not be mistaken for a signed-out session.
    return (error as { status?: number }).status === 401 ? false : null;
  }
}

