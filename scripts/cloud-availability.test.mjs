import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
import { QueryClient, QueryObserver, focusManager, onlineManager } from "@tanstack/react-query";

async function bundle(entry, available, extra = {}) {
  const result = await build({
    entryPoints: [entry], bundle: true, write: false, platform: "node", format: "esm",
    define: {
      "process.env.NEXT_PUBLIC_DEPLOYMENT_MODE": '"cloud"',
      "process.env.NEXT_PUBLIC_CLOUD_AVAILABLE": available === undefined ? "undefined" : JSON.stringify(available),
      // A legacy status must never override the explicit switch.
      "process.env.NEXT_PUBLIC_CLOUD_STATUS": '"beta"',
    }, ...extra,
  });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);
}

for (const flag of [undefined, "false", "TRUE", "1", " true ", "true"]) {
  test(`Cloud flag ${JSON.stringify(flag)} selects honest CTAs and gates network calls`, async () => {
    const client = await bundle("packages/api-client/src/index.ts", flag);
    const site = await bundle("packages/ui/src/config/site.ts", flag);
    const available = flag === "true";
    assert.equal(client.isCloudAvailable, available);
    assert.equal(site.cloudStatus, available ? "live" : "beta");
    assert.equal(site.CLOUD_ACCESS.href, available ? `${site.DASHBOARD_URL}/register` : site.SELFHOST_DOCS_PATH);
    assert.equal(site.CLOUD_CTA.href, available ? `${site.DASHBOARD_URL}/register` : site.SELFHOST_DOCS_PATH);
    const original = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async () => { calls++; return Response.json({ accessToken: "test", user: { id: "u1", email: "test@example.com" }, workspaces: [] }); };
    try {
      if (available) await client.cloudLogin({ email: "test@example.com", password: "password" });
      else await assert.rejects(client.cloudLogin({ email: "test@example.com", password: "password" }), error => error.status === 503);
      assert.equal(calls, available ? 1 : 0);
    } finally { globalThis.fetch = original; }
  });
}

test("Cloud members use control plane ids and roles, never Core membership", async () => {
  const client = await bundle("packages/api-client/src/index.ts", "true");
  const requests = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    requests.push({ url, init });
    if (url.endsWith("/auth/login")) return Response.json({ accessToken: "session", user: { id: "u1", email: "u@example.com" }, workspaces: [{ id: "cloud1", coreWorkspaceId: "core1", name: "Test", plan: "FREE", role: "OWNER", includedMonthlyDeliveries: 10000, currentMonthDeliveries: 0 }] });
    if (init.method === "DELETE") return new Response(null, { status: 204 });
    if (init.method === "GET") return Response.json([{ id: "member1", role: "MEMBER", user: { email: "u@example.com" } }]);
    return Response.json({ id: "member1", role: "MEMBER", user: { email: "u@example.com" } });
  };
  try {
    await client.cloudLogin({ email: "u@example.com", password: "password" });
    const [member] = await client.fetchWorkspaceMembers("core1", false);
    assert.equal(member.role, "VIEWER");
    await client.inviteWorkspaceMember("core1", { email: "v@example.com", role: "VIEWER" }, false);
    await client.changeWorkspaceMemberRole("core1", member, "VIEWER", false);
    await client.removeWorkspaceMember("core1", member, false);
    for (const request of requests.slice(1)) {
      assert.match(request.url, /\/v1\/workspaces\/cloud1\/members/);
      assert.equal(request.init.headers.Authorization, "Bearer session");
      if (request.init.body) assert.equal(JSON.parse(request.init.body).role, "MEMBER");
    }
  } finally { globalThis.fetch = original; }
});

test("Alerts 404 is cached as unavailable across observers, focus and reconnect", async () => {
  const hook = await bundle("apps/dashboard/src/lib/queries/alerts.ts", "true", {
    plugins: [{ name: "hook-context", setup(build) {
      build.onResolve({ filter: /^@\/lib\/(auth-context|queries\/problem)$/ }, args => ({ path: args.path, namespace: "hook-context" }));
      build.onResolve({ filter: /^@tanstack\/react-query$/ }, args => ({ path: args.path, namespace: "hook-context" }));
      build.onLoad({ filter: /.*/, namespace: "hook-context" }, args => ({ contents:
        args.path.includes("auth-context") ? 'export const useAuth = () => ({ activeWorkspace: { id: "core1", cloudWorkspaceId: "cloud1" }, isDemoMode: false, isLoading: false });' :
        args.path.includes("queries/problem") ? 'export const useKestrelQuery = options => options; export const useKestrelMutation = () => ({});' :
        'export const useQueryClient = () => ({ setQueryData() {} });', loader: "js" }));
    } }],
  });
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; return Response.json({ message: "Cannot GET alerts" }, { status: 404 }); };
  const cache = new QueryClient();
  cache.mount();
  let stop;
  try {
    const options = hook.useAlertSettings(true).query;
    assert.equal(await cache.fetchQuery(options), null);
    const observer = new QueryObserver(cache, options);
    stop = observer.subscribe(() => {});
    focusManager.setFocused(false); focusManager.setFocused(true);
    onlineManager.setOnline(false); onlineManager.setOnline(true);
    await new Promise(resolve => setTimeout(resolve, 20));
    stop();
    const remount = new QueryObserver(cache, options);
    stop = remount.subscribe(() => {});
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(calls, 1);
    assert.equal(remount.getCurrentResult().data, null);
    assert.equal(remount.getCurrentResult().isError, false);
  } finally { stop?.(); cache.unmount(); cache.clear(); globalThis.fetch = original; }
});

// Render the actual auth pages and notices with a session fixture, retaining real React hooks.
async function renderPage(entry, flag, mode = "cloud") {
  const { createRequire } = await import("node:module");
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const result = await build({
    entryPoints: [entry], bundle: true, write: false, platform: "node", format: "cjs",
    external: ["react", "react/*", "next/*", "sonner"],
    define: {
      "process.env.NEXT_PUBLIC_DEPLOYMENT_MODE": JSON.stringify(mode),
      "process.env.NEXT_PUBLIC_CLOUD_AVAILABLE": JSON.stringify(flag),
      "process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY": '""',
    },
    plugins: [{ name: "session-fixture", setup(build) {
      build.onResolve({ filter: /^@\/lib\/auth-context$/ }, () => ({ path: "session", namespace: "fixture" }));
      build.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: "router", namespace: "fixture" }));
      build.onLoad({ filter: /.*/, namespace: "fixture" }, args => ({ contents: args.path === "session"
        ? 'export const useAuth = () => ({ isLoading: false, isAuthenticated: false, isDemoMode: false });'
        : 'export const useRouter = () => ({ push() {}, replace() {} });', loader: "js" }));
    } }],
  });
  const mod = { exports: {} };
  new Function("require", "module", "exports", result.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
  const Component = mod.exports.default ?? mod.exports.CloudBetaNotice;
  return renderToStaticMarkup(React.createElement(Component));
}

for (const page of ["login", "register"]) {
  test(`${page}: offline notice, copy command and demo; live and self-hosted auth stay enabled`, async () => {
    const entry = `apps/dashboard/src/app/(auth)/${page}/page.tsx`;
    const offline = await renderPage(entry, "false");
    assert.match(offline, /Managed Cloud is temporarily unavailable/);
    assert.match(offline, /Copy self-hosted install command/);
    assert.match(offline, /git clone https:\/\/github.com\/dmereiauron\/kestrelmq.git/);
    assert.match(offline, /Continue in Demo Mode/);
    assert.match(offline, /type="submit" disabled=""/);
    for (const [flag, mode] of [["true", "cloud"], ["false", "self-hosted"]]) {
      const html = await renderPage(entry, flag, mode);
      assert.doesNotMatch(html, /Managed Cloud is temporarily unavailable/);
      assert.doesNotMatch(html, /type="submit" disabled=""/);
    }
  });
}

test("marketing rollout notice disappears completely when Cloud is available", async () => {
  const entry = "apps/web/src/components/marketing/cloud-beta-notice.tsx";
  assert.match(await renderPage(entry, "false"), /Self-host in 5 minutes/);
  assert.equal(await renderPage(entry, "true"), "");
});
