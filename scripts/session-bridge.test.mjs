import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

async function bundle(entry) {
  const result = await build({ entryPoints: [entry], bundle: true, write: false, platform: "node", format: "esm" });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);
}
const bridge = await bundle("packages/ui/src/lib/session-bridge.ts");
const website = "https://kestrelmq.dev";
const dashboard = "https://app.kestrelmq.dev";
const flush = () => new Promise(resolve => setImmediate(resolve));
class Events {
  listeners = new Map();
  addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, new Set()); this.listeners.get(type).add(fn); }
  removeEventListener(type, fn) { this.listeners.get(type)?.delete(fn); }
  emit(type, event = {}) { for (const fn of this.listeners.get(type) ?? []) fn(event); }
}

test("website accepts only its own dashboard iframe and boolean/null status", () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  globalThis.window = new Events();
  globalThis.document = new Events();
  const requests = [];
  const source = { postMessage: (...args) => requests.push(args) };
  const frame = Object.assign(new Events(), { contentWindow: source });
  const states = [];
  let stop;
  try {
    stop = bridge.listenForDashboardSession(frame, dashboard, status => states.push(status));
    const message = { origin: dashboard, source, data: { type: bridge.SESSION_STATUS, authenticated: true } };
    window.emit("message", { ...message, origin: "https://attacker.example" });
    window.emit("message", { ...message, source: {} });
    window.emit("message", { ...message, data: { type: bridge.SESSION_STATUS, authenticated: "true" } });
    assert.deepEqual(states, []);
    window.emit("message", message);
    window.emit("message", { ...message, data: { type: bridge.SESSION_STATUS, authenticated: false } });
    assert.deepEqual(states, [true, false]);
    window.emit("focus"); window.emit("pageshow"); document.emit("visibilitychange"); frame.emit("load");
    assert.equal(requests.length, 5);
    assert.ok(requests.every(([data, origin]) => origin === dashboard && data.type === bridge.SESSION_CHECK));
    stop(); window.emit("focus");
    assert.equal(requests.length, 5);
  } finally { stop?.(); globalThis.window = originalWindow; globalThis.document = originalDocument; }
});

test("dashboard validates session, restricts parent, ignores stale requests and cleans up", async () => {
  const originalWindow = globalThis.window;
  globalThis.window = new Events();
  const responses = [];
  const parent = { postMessage: (...args) => responses.push(args) };
  window.parent = parent;
  const pending = [];
  let stop;
  try {
    stop = bridge.serveDashboardSession(website, () => new Promise(resolve => pending.push(resolve)));
    assert.equal(pending.length, 1);
    const message = { origin: website, source: parent, data: { type: bridge.SESSION_CHECK } };
    window.emit("message", { ...message, origin: "https://attacker.example" });
    window.emit("message", { ...message, source: {} });
    assert.equal(pending.length, 1);
    window.emit("message", message);
    pending[1](false); await flush();
    pending[0](true); await flush();
    assert.deepEqual(responses, [[{ type: bridge.SESSION_STATUS, authenticated: false }, website]]);
    window.emit("storage"); pending[2](true); await flush();
    assert.deepEqual(responses[1], [{ type: bridge.SESSION_STATUS, authenticated: true }, website]);
    window.emit("storage"); stop(); pending[3](false); await flush();
    assert.equal(responses.length, 2);
    window.emit("storage"); assert.equal(pending.length, 4);
  } finally { stop?.(); globalThis.window = originalWindow; }
});

test("unreachable backend produces unknown status, with no credentials in messages", async () => {
  const originalWindow = globalThis.window;
  const responses = [];
  globalThis.window = Object.assign(new Events(), { parent: { postMessage: (...args) => responses.push(args) } });
  const stop = bridge.serveDashboardSession(website, async () => { throw new Error("offline"); });
  try {
    await flush();
    assert.deepEqual(responses, [[{ type: bridge.SESSION_STATUS, authenticated: null }, website]]);
  } finally { stop(); globalThis.window = originalWindow; }
});

test("existing dashboard tokens survive navigation and reflect another tab's login/logout", async () => {
  const state = await bundle("packages/api-client/src/cloud-state.ts");
  const originalWindow = globalThis.window;
  const storage = new Map([["kmq.cloud.token.v1", "existing-session"]]);
  globalThis.window = { localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) } };
  try {
    assert.equal(state.getCloudToken(), "existing-session");
    storage.delete("kmq.cloud.token.v1");
    assert.equal(state.getCloudToken(), null);
    storage.set("kmq.cloud.token.v1", "new-session");
    assert.equal(state.getCloudToken(), "new-session");
    state.clearCloudSessionState();
    assert.equal(state.getCloudToken(), null);
    assert.equal(storage.size, 0);
  } finally { globalThis.window = originalWindow; }
});

test("dashboard reports backend-validated session, handles expiry and preserves token on outages", async () => {
  const result = await build({
    entryPoints: ["apps/dashboard/src/lib/session-status.ts"], bundle: true, write: false, platform: "node", format: "esm",
    define: { "process.env.NEXT_PUBLIC_DEPLOYMENT_MODE": '"cloud"', "process.env.NEXT_PUBLIC_CLOUD_AVAILABLE": '"true"' },
  });
  const { validateDashboardSession } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;
  const storage = new Map();
  globalThis.window = { localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) } };
  let calls = 0;
  let status = 200;
  globalThis.fetch = async (url, init) => {
    calls++;
    assert.match(url, /\/v1\/auth\/me$/);
    assert.equal(init.headers.Authorization, "Bearer existing-session");
    return Response.json(status === 200 ? { user: { id: "u1", email: "test@example.com" }, workspaces: [] } : { status, title: "Error" }, { status });
  };
  try {
    assert.equal(await validateDashboardSession(), false);
    assert.equal(calls, 0);
    storage.set("kmq.cloud.token.v1", "existing-session");
    assert.equal(await validateDashboardSession(), true);
    status = 503;
    assert.equal(await validateDashboardSession(), null);
    assert.equal(storage.get("kmq.cloud.token.v1"), "existing-session");
    status = 401;
    assert.equal(await validateDashboardSession(), false);
    assert.equal(storage.size, 0);
  } finally { globalThis.window = originalWindow; globalThis.fetch = originalFetch; }
});
