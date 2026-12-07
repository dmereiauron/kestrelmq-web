/** No credentials or user data belong in this protocol. */
export const SESSION_CHECK = "kestrelmq:session-check";
export const SESSION_STATUS = "kestrelmq:session-status";
export type SessionStatus = boolean | null;

export function isTrustedBridgeMessage(
  event: MessageEvent,
  origin: string,
  source: Window | null,
  type: string,
): boolean {
  return source !== null && event.origin === origin && event.source === source &&
    typeof event.data === "object" && event.data !== null && event.data.type === type;
}

export function listenForDashboardSession(
  frame: HTMLIFrameElement,
  dashboardOrigin: string,
  onStatus: (status: SessionStatus) => void,
): () => void {
  const check = () => frame.contentWindow?.postMessage({ type: SESSION_CHECK }, dashboardOrigin);
  const receive = (event: MessageEvent) => {
    if (!isTrustedBridgeMessage(event, dashboardOrigin, frame.contentWindow, SESSION_STATUS)) return;
    const status: unknown = event.data.authenticated;
    if (typeof status === "boolean" || status === null) onStatus(status);
  };
  window.addEventListener("message", receive);
  window.addEventListener("focus", check);
  window.addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", check);
  frame.addEventListener("load", check);
  check();
  return () => {
    window.removeEventListener("message", receive);
    window.removeEventListener("focus", check);
    window.removeEventListener("pageshow", check);
    document.removeEventListener("visibilitychange", check);
    frame.removeEventListener("load", check);
  };
}

export function serveDashboardSession(
  websiteOrigin: string,
  validate: () => Promise<SessionStatus>,
): () => void {
  let disposed = false;
  let revision = 0;
  const check = async () => {
    const current = ++revision;
    const authenticated = await validate().catch(() => null);
    // Ignore stale responses, including a request overtaken by logout in another tab.
    if (!disposed && current === revision) {
      window.parent.postMessage({ type: SESSION_STATUS, authenticated }, websiteOrigin);
    }
  };
  const receive = (event: MessageEvent) => {
    if (isTrustedBridgeMessage(event, websiteOrigin, window.parent, SESSION_CHECK)) void check();
  };
  if (window.parent === window) return () => {};
  window.addEventListener("message", receive);
  window.addEventListener("storage", check);
  // Also handles the initial check arriving before the frame's JS has hydrated.
  void check();
  return () => {
    disposed = true;
    revision++;
    window.removeEventListener("message", receive);
    window.removeEventListener("storage", check);
  };
}
