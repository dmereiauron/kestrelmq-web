"use client";

import { useEffect } from "react";
import { WEB_URL } from "@kestrelmq/ui/config/site";
import { serveDashboardSession } from "@kestrelmq/ui/lib/session-bridge";
import { validateDashboardSession } from "@/lib/session-status";

export default function SessionStatusPage() {
  useEffect(() => serveDashboardSession(new URL(WEB_URL).origin, validateDashboardSession), []);
  return null;
}
