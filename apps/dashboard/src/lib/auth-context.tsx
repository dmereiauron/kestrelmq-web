"use client";

import * as React from "react";
import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  checkBackendHealth,
  cloudLogin,
  cloudLogout,
  cloudRegister,
  fetchCloudSession,
  hasCloudSessionToken,
  invalidateCoreToken,
  createKestrelSdkClient,
  createWorkspace,
  DEMO_USER,
  fetchCurrentUser,
  INITIAL_DEMO_WORKSPACES,
  isNetworkUnreachableError,
  KESTREL_API_URL,
  listWorkspaces,
  loginAccount,
  logoutSession,
  refreshSession,
  registerAccount,
  savePersistedLiveWorkspaces,
  slugifyWorkspaceName,
  type AuthTokenResponse,
  type AuthUser,
  type CreateWorkspaceInput,
  type KestrelClient,
  type LoginInput,
  type CloudSession,
  type RegisterInput,
  type WorkspaceSummary,
} from "@kestrelmq/api-client";
import { isCloudMode, isCloudAvailable } from "@/config/deployment";

const STORAGE_KEY = "kmq.auth.session.v1";
const DEFAULT_ACCESS_TTL_SEC = 900;
let refreshInFlightPromise: Promise<boolean> | null = null;

/**
 * Non-sensitive UI preferences only. Auth tokens live in HttpOnly cookies
 * (`kmq_access` / `kmq_refresh`) set by the API and are never readable here.
 */
interface PersistedSession {
  activeWorkspaceId: string | null;
  demoMode: boolean;
  demoWorkspaces?: WorkspaceSummary[];
}

export interface AuthContextValue {
  user: AuthUser | null;
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  isDemoMode: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  kestrel: KestrelClient;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<boolean>;
  selectWorkspace: (workspaceId: string) => void;
  createNewWorkspace: (input: CreateWorkspaceInput) => Promise<WorkspaceSummary>;
  patchActiveWorkspace: (patch: Partial<WorkspaceSummary>) => void;
  enterDemoMode: () => void;
  enableDemoMode: (reason?: "manual" | "unreachable") => void;
  setDemoMode: (enabled: boolean) => Promise<boolean>;
  reloadWorkspaces: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

function readPersistedSession(): PersistedSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedSession>;
    // Legacy blobs may carry tokens/user/workspaces; keep only safe fields.
    return {
      activeWorkspaceId: parsed.activeWorkspaceId ?? null,
      demoMode: Boolean(parsed.demoMode),
      demoWorkspaces: parsed.demoWorkspaces,
    };
  } catch {
    return null;
  }
}

function writePersistedSession(session: PersistedSession | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

function DemoQueryObserver({
  isDemoMode,
  enterDemoMode,
}: {
  isDemoMode: boolean;
  enterDemoMode: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const demoParam = searchParams.get("demo");

  React.useEffect(() => {
    const normalizedPath = pathname?.replace(/\/+$/, "") ?? "";
    if (normalizedPath !== "/dashboard/deliveries" || demoParam !== "1") {
      return;
    }
    if (!isDemoMode) {
      enterDemoMode();
      toast.success("Demo Mode active", {
        id: "kmq-demo-mode-toast",
        description: "Exploring Demo Store with stateful mock data.",
      });
      return;
    }
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("demo");
    const nextQuery = nextParams.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, {
      scroll: false,
    });
  }, [pathname, demoParam, searchParams, isDemoMode, enterDemoMode, router]);

  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [accessTtlSec, setAccessTtlSec] = React.useState<number>(
    DEFAULT_ACCESS_TTL_SEC
  );
  const [liveWorkspaces, setLiveWorkspaces] = React.useState<WorkspaceSummary[]>(
    []
  );
  const [demoWorkspaces, setDemoWorkspaces] = React.useState<WorkspaceSummary[]>(
    INITIAL_DEMO_WORKSPACES
  );
  const demoWorkspacesRef = React.useRef<WorkspaceSummary[]>(demoWorkspaces);
  React.useEffect(() => {
    demoWorkspacesRef.current = demoWorkspaces;
  }, [demoWorkspaces]);
  const [activeWorkspaceId, setActiveWorkspaceId] = React.useState<
    string | null
  >(null);
  const [isDemoMode, setIsDemoMode] = React.useState<boolean>(false);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  const workspaces = isDemoMode ? demoWorkspaces : liveWorkspaces;
  const activeWorkspace = React.useMemo(() => {
    if (workspaces.length === 0) return null;
    return (
      workspaces.find((ws) => ws.id === activeWorkspaceId) ?? workspaces[0]
    );
  }, [workspaces, activeWorkspaceId]);

  const effectiveUser = isDemoMode ? user ?? DEMO_USER : user;

  // Persist changes after initial hydration
  React.useEffect(() => {
    if (isLoading) return;
    writePersistedSession({
      activeWorkspaceId: activeWorkspace?.id ?? activeWorkspaceId,
      demoMode: isDemoMode,
      demoWorkspaces,
    });
  }, [
    activeWorkspace?.id,
    activeWorkspaceId,
    isDemoMode,
    demoWorkspaces,
    isLoading,
  ]);

  const hydrateWorkspaces = React.useCallback(
    async (
      userId?: string | null,
      preferredWorkspaceId?: string | null,
      fallbackWorkspaces?: WorkspaceSummary[]
    ): Promise<WorkspaceSummary[]> => {
      const fetched = await listWorkspaces(userId);
      const resolved =
        fetched.length > 0
          ? fetched
          : fallbackWorkspaces && fallbackWorkspaces.length > 0
            ? fallbackWorkspaces
            : [];
      setLiveWorkspaces(resolved);
      if (userId && resolved.length > 0) {
        savePersistedLiveWorkspaces(userId, resolved);
      }
      if (resolved.length > 0) {
        const matched = preferredWorkspaceId
          ? resolved.find((w) => w.id === preferredWorkspaceId)
          : null;
        setActiveWorkspaceId((matched ?? resolved[0]).id);
      } else {
        setActiveWorkspaceId(null);
      }
      return resolved;
    },
    []
  );

  const applyAuthResponse = React.useCallback((auth: AuthTokenResponse) => {
    setAccessTtlSec(auth.expiresIn ?? DEFAULT_ACCESS_TTL_SEC);
    setUser(auth.user);
    setIsDemoMode(false);
  }, []);

  const applyCloudSession = React.useCallback(
    (session: CloudSession, preferredWorkspaceId?: string | null) => {
      setUser(session.user);
      setIsDemoMode(false);
      setLiveWorkspaces(session.workspaces);
      const matched = preferredWorkspaceId
        ? session.workspaces.find((w) => w.id === preferredWorkspaceId)
        : null;
      setActiveWorkspaceId((matched ?? session.workspaces[0])?.id ?? null);
    },
    []
  );

  const clearSession = React.useCallback(() => {
    setUser(null);
    setLiveWorkspaces([]);
    setActiveWorkspaceId(null);
  }, []);

  // Rotates the cookie pair via POST /v1/auth/refresh (credentials: include).
  const refresh = React.useCallback(async (): Promise<boolean> => {
    if (isCloudMode) {
      // Cloud has no refresh flow: drop cached Core tokens so the next call re-exchanges.
      invalidateCoreToken();
      return hasCloudSessionToken();
    }
    if (refreshInFlightPromise) {
      return refreshInFlightPromise;
    }

    const promise = (async () => {
      try {
        await refreshSession();
        return true;
      } catch (err) {
        if (isNetworkUnreachableError(err)) {
          setIsDemoMode(true);
          toast.info("Live API unreachable — switched to Demo Mode", {
            description: `Could not reach ${KESTREL_API_URL}.`,
          });
          return false;
        }
        // Session family expired or revoked (RFC 9700 reuse detection)
        clearSession();
        return false;
      } finally {
        refreshInFlightPromise = null;
      }
    })();

    refreshInFlightPromise = promise;
    return promise;
  }, [clearSession]);

  const enableDemoMode = React.useCallback(
    (reason: "manual" | "unreachable" = "manual") => {
      setIsDemoMode(true);
      setUser((prev) => prev ?? DEMO_USER);
      setActiveWorkspaceId((prev) => {
        const currentDemoWorkspaces = demoWorkspacesRef.current;
        const exists = currentDemoWorkspaces.some((w) => w.id === prev);
        return exists
          ? prev
          : currentDemoWorkspaces[0]?.id ?? INITIAL_DEMO_WORKSPACES[0].id;
      });
      if (reason === "unreachable") {
        toast.info("Backend unreachable — Demo Mode activated", {
          description: `Exploring mock control plane data (${KESTREL_API_URL} offline).`,
        });
      }
    },
    []
  );

  const enterDemoMode = React.useCallback(() => {
    enableDemoMode("manual");
  }, [enableDemoMode]);

  // Initial session hydration & automatic Demo Mode activation (?demo=1 or unreachable backend)
  React.useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const saved = readPersistedSession();

      if (saved?.demoWorkspaces && saved.demoWorkspaces.length > 0) {
        setDemoWorkspaces(saved.demoWorkspaces);
        demoWorkspacesRef.current = saved.demoWorkspaces;
      }

      const normalizedPathname =
        typeof window !== "undefined"
          ? window.location.pathname.replace(/\/+$/, "")
          : "";
      const isDemoQueryRequested =
        typeof window !== "undefined" &&
        normalizedPathname === "/dashboard/deliveries" &&
        new URLSearchParams(window.location.search).get("demo") === "1";

      if (isDemoQueryRequested) {
        if (!cancelled) {
          enterDemoMode();
          setIsLoading(false);
        }
        return;
      }

      if (saved?.demoMode) {
        if (!cancelled) {
          setUser((prev) => prev ?? DEMO_USER);
          setActiveWorkspaceId(
            saved.activeWorkspaceId ?? INITIAL_DEMO_WORKSPACES[0].id
          );
          setIsDemoMode(true);
          setIsLoading(false);
        }
        return;
      }

      const onDashboardRoute =
        typeof window !== "undefined" &&
        (window.location.pathname.startsWith("/dashboard") ||
          window.location.pathname.startsWith("/settings"));

      if (isCloudMode) {
        if (!isCloudAvailable || !hasCloudSessionToken()) {
          if (!cancelled) setIsLoading(false);
          return;
        }
        try {
          const session = await fetchCloudSession();
          if (cancelled) return;
          applyCloudSession(session, saved?.activeWorkspaceId);
        } catch (err) {
          if (cancelled) return;
          if (isNetworkUnreachableError(err) && onDashboardRoute) {
            setUser(DEMO_USER);
            setIsDemoMode(true);
            setActiveWorkspaceId(INITIAL_DEMO_WORKSPACES[0].id);
            toast.info("Backend offline — Demo Mode enabled", {
              description: "Could not reach the KestrelMQ Cloud API.",
            });
          }
          // An expired Cloud token was already cleared by the API layer -> unauthenticated.
        }
        if (!cancelled) setIsLoading(false);
        return;
      }

      try {
        let me: AuthUser;
        try {
          me = await fetchCurrentUser();
        } catch (err) {
          const status = (err as { status?: number } | null)?.status;
          if (status !== 401) throw err;
          // Access cookie expired: rotate via the refresh cookie, then retry once.
          await refreshSession();
          me = await fetchCurrentUser();
        }
        if (cancelled) return;
        setUser(me);
        setIsDemoMode(false);
        await hydrateWorkspaces(me.id, saved?.activeWorkspaceId);
        if (!cancelled) setIsLoading(false);
        return;
      } catch (err) {
        if (cancelled) return;
        if (isNetworkUnreachableError(err) && onDashboardRoute) {
          setUser(DEMO_USER);
          setIsDemoMode(true);
          setActiveWorkspaceId(INITIAL_DEMO_WORKSPACES[0].id);
          toast.info("Backend offline — Demo Mode enabled", {
            description: `Using realistic mock data while ${KESTREL_API_URL} is unreachable.`,
          });
        }
        // Otherwise: no valid cookie session -> unauthenticated.
        setIsLoading(false);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [hydrateWorkspaces, enterDemoMode, applyCloudSession]);

  // Proactive silent cookie rotation 60s before the access token expires
  React.useEffect(() => {
    if (isCloudMode || isDemoMode || !user) return;
    const intervalMs = Math.max(30, accessTtlSec - 60) * 1000;
    const timer = window.setInterval(() => {
      void refresh();
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isDemoMode, user, accessTtlSec, refresh]);

  const login = React.useCallback(
    async (input: LoginInput) => {
      if (isCloudMode) {
        applyCloudSession(await cloudLogin(input));
        return;
      }
      const auth = await loginAccount(input);
      applyAuthResponse(auth);
      await hydrateWorkspaces(auth.user.id, null);
    },
    [applyAuthResponse, applyCloudSession, hydrateWorkspaces]
  );

  const register = React.useCallback(
    async (input: RegisterInput) => {
      if (isCloudMode) {
        applyCloudSession(await cloudRegister(input));
        return;
      }
      const auth = await registerAccount(input);
      applyAuthResponse(auth);
      await hydrateWorkspaces(auth.user.id, null);
    },
    [applyAuthResponse, applyCloudSession, hydrateWorkspaces]
  );

  const logout = React.useCallback(async () => {
    clearSession();
    setIsDemoMode(false);
    writePersistedSession(null);
    if (isCloudMode) {
      cloudLogout();
      return;
    }
    try {
      await logoutSession();
    } catch {
      // Ignore network errors during sign-out cleanup
    }
  }, [clearSession]);

  const selectWorkspace = React.useCallback((workspaceId: string) => {
    setActiveWorkspaceId(workspaceId);
  }, []);

  const patchActiveWorkspace = React.useCallback(
    (rawPatch: Partial<WorkspaceSummary>) => {
      const patch = Object.fromEntries(
        Object.entries(rawPatch).filter(([, v]) => v !== undefined)
      ) as Partial<WorkspaceSummary>;
      const targetId = patch.id ?? activeWorkspace?.id;
      if (!targetId) return;
      if (isDemoMode) {
        setDemoWorkspaces((prev) =>
          prev.map((ws) => (ws.id === targetId ? { ...ws, ...patch } : ws))
        );
      } else {
        setLiveWorkspaces((prev) => {
          const updated = prev.map((ws) =>
            ws.id === targetId ? { ...ws, ...patch } : ws
          );
          if (user?.id && !isCloudMode) {
            savePersistedLiveWorkspaces(user.id, updated);
          }
          return updated;
        });
      }
    },
    [activeWorkspace?.id, isDemoMode, user]
  );

  const createNewWorkspace = React.useCallback(
    async (input: CreateWorkspaceInput): Promise<WorkspaceSummary> => {
      if (isDemoMode) {
        const now = new Date().toISOString();
        const slug =
          input.slug?.trim() ||
          slugifyWorkspaceName(input.name) ||
          `ws-${Date.now()}`;
        const created: WorkspaceSummary = {
          id:
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `ws_${Date.now()}`,
          name: input.name.trim(),
          slug,
          plan: "FREE",
          role: "OWNER",
          createdAt: now,
          updatedAt: now,
        };
        setDemoWorkspaces((prev) => [...prev, created]);
        setActiveWorkspaceId(created.id);
        return created;
      }

      if (!user) {
        throw new Error("Sign in required to create a live workspace.");
      }
      if (isCloudMode) {
        throw new Error(
          "Creating additional workspaces is not available on KestrelMQ Cloud yet."
        );
      }

      const created = await createWorkspace(input, user);
      setLiveWorkspaces((prev) => {
        const next = [...prev.filter((w) => w.id !== created.id), created];
        if (user?.id) {
          savePersistedLiveWorkspaces(user.id, next);
        }
        return next;
      });
      setActiveWorkspaceId(created.id);
      return created;
    },
    [isDemoMode, user]
  );

  const setDemoMode = React.useCallback(
    async (enabled: boolean): Promise<boolean> => {
      if (enabled) {
        enterDemoMode();
        toast.success("Demo Mode enabled", {
          description: "All Control Plane actions now run against stateful mock data.",
        });
        return true;
      }

      // Switching from Demo Mode -> Live API
      const reachable = await checkBackendHealth(2000);
      if (!reachable) {
        setIsDemoMode(true);
        toast.error("Live API is unreachable", {
          description: `No NestJS server responded at ${KESTREL_API_URL}. Staying in Demo Mode.`,
        });
        return false;
      }

      try {
        if (isCloudMode) {
          applyCloudSession(await fetchCloudSession(), activeWorkspaceId);
          toast.success("Connected to Live API", {
            description: KESTREL_API_URL,
          });
          return true;
        }
        const me = await fetchCurrentUser();
        setUser(me);
        await hydrateWorkspaces(
          me.id,
          activeWorkspaceId,
          liveWorkspaces
        );
        setIsDemoMode(false);
        toast.success("Connected to Live API", {
          description: KESTREL_API_URL,
        });
        return true;
      } catch {
        // No valid cookie session; fall through to unauthenticated state
      }

      setIsDemoMode(false);
      setUser(null);
      return true;
    },
    [
      activeWorkspaceId,
      liveWorkspaces,
      enterDemoMode,
      hydrateWorkspaces,
      applyCloudSession,
    ]
  );

  const reloadWorkspaces = React.useCallback(async () => {
    if (isDemoMode || !user) return;
    if (isCloudMode) {
      applyCloudSession(await fetchCloudSession(), activeWorkspaceId);
      return;
    }
    await hydrateWorkspaces(
      user.id,
      activeWorkspaceId,
      liveWorkspaces
    );
  }, [
    isDemoMode,
    user,
    activeWorkspaceId,
    liveWorkspaces,
    hydrateWorkspaces,
    applyCloudSession,
  ]);

  const kestrel = React.useMemo(
    () =>
      createKestrelSdkClient(
        activeWorkspace?.id ?? (isDemoMode ? INITIAL_DEMO_WORKSPACES[0].id : ""),
        {
          demoMode: isDemoMode,
          onRefreshSession: refresh,
        }
      ),
    [activeWorkspace?.id, isDemoMode, refresh]
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user: effectiveUser,
      workspaces,
      activeWorkspace,
      isDemoMode,
      isLoading,
      isAuthenticated: Boolean(user) || isDemoMode,
      kestrel,
      login,
      register,
      logout,
      refresh,
      selectWorkspace,
      createNewWorkspace,
      patchActiveWorkspace,
      enterDemoMode,
      enableDemoMode,
      setDemoMode,
      reloadWorkspaces,
    }),
    [
      effectiveUser,
      workspaces,
      activeWorkspace,
      isDemoMode,
      isLoading,
      user,
      kestrel,
      login,
      register,
      logout,
      refresh,
      selectWorkspace,
      createNewWorkspace,
      patchActiveWorkspace,
      enterDemoMode,
      enableDemoMode,
      setDemoMode,
      reloadWorkspaces,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      <Suspense fallback={null}>
        <DemoQueryObserver
          isDemoMode={isDemoMode}
          enterDemoMode={enterDemoMode}
        />
      </Suspense>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth() must be used within <AuthProvider />.");
  }
  return ctx;
}
