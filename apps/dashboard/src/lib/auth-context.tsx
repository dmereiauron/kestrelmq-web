"use client";

import * as React from "react";
import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  checkBackendHealth,
  createKestrelSdkClient,
  createWorkspace,
  DEMO_USER,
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
  type RegisterInput,
  type WorkspaceSummary,
} from "@kestrelmq/api-client";

const STORAGE_KEY = "kmq.auth.session.v1";
let refreshInFlightPromise: Promise<string | null> | null = null;

interface PersistedSession {
  accessToken: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
  user: AuthUser | null;
  activeWorkspaceId: string | null;
  demoMode: boolean;
  liveWorkspaces?: WorkspaceSummary[];
  demoWorkspaces?: WorkspaceSummary[];
}

export interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  isDemoMode: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  kestrel: KestrelClient;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<string | null>;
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
    return JSON.parse(raw) as PersistedSession;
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
        description: "Exploring Acme Commerce with stateful mock data.",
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
  const [accessToken, setAccessToken] = React.useState<string | null>(null);
  const [refreshToken, setRefreshToken] = React.useState<string | null>(null);
  const [expiresAt, setExpiresAt] = React.useState<number | null>(null);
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
      accessToken,
      refreshToken,
      expiresAt,
      user,
      activeWorkspaceId: activeWorkspace?.id ?? activeWorkspaceId,
      demoMode: isDemoMode,
      liveWorkspaces,
      demoWorkspaces,
    });
  }, [
    accessToken,
    refreshToken,
    expiresAt,
    user,
    activeWorkspace?.id,
    activeWorkspaceId,
    isDemoMode,
    liveWorkspaces,
    demoWorkspaces,
    isLoading,
  ]);

  const hydrateWorkspacesForToken = React.useCallback(
    async (
      token: string,
      userId?: string | null,
      preferredWorkspaceId?: string | null,
      fallbackWorkspaces?: WorkspaceSummary[]
    ): Promise<WorkspaceSummary[]> => {
      const fetched = await listWorkspaces(token, userId);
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
    const computedExpiresAt = Date.now() + (auth.expiresIn ?? 900) * 1000;
    setAccessToken(auth.accessToken);
    setRefreshToken(auth.refreshToken);
    setExpiresAt(computedExpiresAt);
    setUser(auth.user);
    setIsDemoMode(false);
  }, []);

  const refresh = React.useCallback(async (): Promise<string | null> => {
    if (!refreshToken) return null;
    if (refreshInFlightPromise) {
      return refreshInFlightPromise;
    }

    const promise = (async () => {
      try {
        const next = await refreshSession(refreshToken);
        applyAuthResponse(next);
        return next.accessToken;
      } catch (err) {
        if (isNetworkUnreachableError(err)) {
          setIsDemoMode(true);
          toast.info("Live API unreachable — switched to Demo Mode", {
            description: `Could not reach ${KESTREL_API_URL}.`,
          });
          return null;
        }
        // Session family expired or revoked (RFC 9700 reuse detection)
        setAccessToken(null);
        setRefreshToken(null);
        setExpiresAt(null);
        setUser(null);
        setLiveWorkspaces([]);
        setActiveWorkspaceId(null);
        writePersistedSession(null);
        return null;
      } finally {
        refreshInFlightPromise = null;
      }
    })();

    refreshInFlightPromise = promise;
    return promise;
  }, [refreshToken, applyAuthResponse]);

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
          if (saved) {
            setAccessToken(saved.accessToken);
            setRefreshToken(saved.refreshToken);
            setExpiresAt(saved.expiresAt);
            if (saved.user) {
              setUser(saved.user);
            }
            if (saved.liveWorkspaces && saved.liveWorkspaces.length > 0) {
              setLiveWorkspaces(saved.liveWorkspaces);
            }
          }
          enterDemoMode();
          setIsLoading(false);
        }
        return;
      }

      if (saved?.demoMode) {
        if (!cancelled) {
          setUser(saved.user ?? DEMO_USER);
          setAccessToken(saved.accessToken);
          setRefreshToken(saved.refreshToken);
          setExpiresAt(saved.expiresAt);
          if (saved.liveWorkspaces && saved.liveWorkspaces.length > 0) {
            setLiveWorkspaces(saved.liveWorkspaces);
          }
          setActiveWorkspaceId(
            saved.activeWorkspaceId ?? INITIAL_DEMO_WORKSPACES[0].id
          );
          setIsDemoMode(true);
          setIsLoading(false);
        }
        return;
      }

      if (saved?.accessToken || saved?.refreshToken) {
        try {
          let validToken = saved.accessToken;
          let resolvedUser = saved.user;
          const isExpired =
            !validToken ||
            (typeof saved.expiresAt === "number" &&
              saved.expiresAt <= Date.now() + 15_000);

          if (isExpired && saved.refreshToken) {
            const refreshed = await refreshSession(saved.refreshToken);
            if (!cancelled) {
              applyAuthResponse(refreshed);
            }
            validToken = refreshed.accessToken;
            resolvedUser = refreshed.user;
          } else if (validToken && saved.user && !cancelled) {
            setAccessToken(validToken);
            setRefreshToken(saved.refreshToken);
            setExpiresAt(saved.expiresAt);
            setUser(saved.user);
          }

          if (validToken) {
            await hydrateWorkspacesForToken(
              validToken,
              resolvedUser?.id,
              saved.activeWorkspaceId,
              saved.liveWorkspaces
            );
            if (!cancelled) {
              setIsDemoMode(false);
              setIsLoading(false);
            }
            return;
          }
        } catch (err) {
          if (isNetworkUnreachableError(err)) {
            if (!cancelled) {
              setUser(saved.user ?? DEMO_USER);
              setIsDemoMode(true);
              setActiveWorkspaceId(INITIAL_DEMO_WORKSPACES[0].id);
              setIsLoading(false);
              toast.info("Backend offline — Demo Mode enabled", {
                description: `Using realistic mock data while ${KESTREL_API_URL} is unreachable.`,
              });
            }
            return;
          }
          // Token invalid/expired and refresh failed; clear stale tokens
          writePersistedSession(null);
        }
      }

      // No active session: only probe backend health on /dashboard routes so public pages stay network-silent
      const onDashboardRoute =
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/dashboard");
      if (!onDashboardRoute) {
        if (!cancelled) {
          setIsLoading(false);
        }
        return;
      }

      const reachable = await checkBackendHealth(1500);
      if (!cancelled) {
        if (!reachable) {
          setIsDemoMode(true);
          setUser(DEMO_USER);
          setActiveWorkspaceId(INITIAL_DEMO_WORKSPACES[0].id);
        }
        setIsLoading(false);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [applyAuthResponse, hydrateWorkspacesForToken, enterDemoMode]);

  // Proactive silent refresh 60s before access token expiry
  React.useEffect(() => {
    if (isDemoMode || !refreshToken || !expiresAt) return;
    const msUntilRefresh = Math.max(5_000, expiresAt - Date.now() - 60_000);
    const timer = window.setTimeout(() => {
      void refresh();
    }, msUntilRefresh);
    return () => window.clearTimeout(timer);
  }, [isDemoMode, refreshToken, expiresAt, refresh]);

  const login = React.useCallback(
    async (input: LoginInput) => {
      const auth = await loginAccount(input);
      applyAuthResponse(auth);
      await hydrateWorkspacesForToken(auth.accessToken, auth.user.id, null);
    },
    [applyAuthResponse, hydrateWorkspacesForToken]
  );

  const register = React.useCallback(
    async (input: RegisterInput) => {
      const auth = await registerAccount(input);
      applyAuthResponse(auth);
      await hydrateWorkspacesForToken(auth.accessToken, auth.user.id, null);
    },
    [applyAuthResponse, hydrateWorkspacesForToken]
  );

  const logout = React.useCallback(async () => {
    const tokenToRevoke = refreshToken;
    const bearer = accessToken;
    setAccessToken(null);
    setRefreshToken(null);
    setExpiresAt(null);
    setUser(null);
    setLiveWorkspaces([]);
    setActiveWorkspaceId(null);
    setIsDemoMode(false);
    writePersistedSession(null);

    if (tokenToRevoke || bearer) {
      try {
        await logoutSession(tokenToRevoke, bearer);
      } catch {
        // Ignore network errors during sign-out cleanup
      }
    }
  }, [refreshToken, accessToken]);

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
          if (user?.id) {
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

      if (!accessToken) {
        throw new Error("Sign in required to create a live workspace.");
      }

      const created = await createWorkspace(accessToken, input, user);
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
    [isDemoMode, accessToken, user]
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

      if (accessToken) {
        try {
          await hydrateWorkspacesForToken(
            accessToken,
            user?.id,
            activeWorkspaceId,
            liveWorkspaces
          );
          setIsDemoMode(false);
          toast.success("Connected to Live API", {
            description: KESTREL_API_URL,
          });
          return true;
        } catch {
          // Token expired; fall through to unauthenticated state
        }
      }

      setIsDemoMode(false);
      setUser(null);
      return true;
    },
    [
      accessToken,
      user,
      activeWorkspaceId,
      liveWorkspaces,
      enterDemoMode,
      hydrateWorkspacesForToken,
    ]
  );

  const reloadWorkspaces = React.useCallback(async () => {
    if (isDemoMode || !accessToken) return;
    await hydrateWorkspacesForToken(
      accessToken,
      user?.id,
      activeWorkspaceId,
      liveWorkspaces
    );
  }, [
    isDemoMode,
    accessToken,
    user,
    activeWorkspaceId,
    liveWorkspaces,
    hydrateWorkspacesForToken,
  ]);

  const kestrel = React.useMemo(
    () =>
      createKestrelSdkClient(
        accessToken ?? "",
        activeWorkspace?.id ?? (isDemoMode ? INITIAL_DEMO_WORKSPACES[0].id : ""),
        {
          demoMode: isDemoMode,
          onRefreshToken: refresh,
        }
      ),
    [accessToken, activeWorkspace?.id, isDemoMode, refresh]
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user: effectiveUser,
      accessToken,
      refreshToken,
      workspaces,
      activeWorkspace,
      isDemoMode,
      isLoading,
      isAuthenticated: Boolean((user && accessToken) || isDemoMode),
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
      accessToken,
      refreshToken,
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
