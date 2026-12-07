"use client";

import { useEffect, useRef, useState } from "react";
import { DASHBOARD_URL } from "@kestrelmq/ui/config/site";
import { listenForDashboardSession, type SessionStatus } from "@kestrelmq/ui/lib/session-bridge";

export function useDashboardSession() {
  const [authenticated, setAuthenticated] = useState<SessionStatus>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (!frame.current) return;
    return listenForDashboardSession(frame.current, new URL(DASHBOARD_URL).origin, setAuthenticated);
  }, []);
  return { authenticated, frame };
}
