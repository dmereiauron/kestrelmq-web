import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

const result = await build({
  entryPoints: ["packages/api-client/src/index.ts"], bundle: true, write: false,
  platform: "node", format: "esm",
  define: { "process.env.NEXT_PUBLIC_DEPLOYMENT_MODE": '"self-hosted"' },
});
const client = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);

test("workspace save persists only supported fields with explicit tenant scope", async () => {
  const original = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url, init });
    return Response.json({ id: "workspace-1", name: "Renamed", retentionDays: 42, rateLimitPerMinute: 120 });
  };
  try {
    await client.updateWorkspaceSettings("workspace-1", { name: " Renamed ", slug: "ignored", plan: "PRO" }, false);
    assert.equal(requests[0].init.method, "PATCH");
    assert.equal(requests[0].init.headers["X-Workspace-Id"], "workspace-1");
    assert.deepEqual(JSON.parse(requests[0].init.body), { name: "Renamed" });
    const read = await client.getWorkspaceDetails("workspace-1", false);
    assert.equal(read.name, "Renamed");
    assert.equal(read.retentionDays, 42);
    assert.equal(read.rateLimitPerMinute, 120);
    assert.equal(read.monthlyDeliveries, 0);
    assert.equal(read.canSelfManagePlan, false);
  } finally { globalThis.fetch = original; }
});

test("sandbox history retains raw body and signature diagnostics", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ data: [{ id: "r1", method: "POST", receivedAt: "2026-12-07T00:00:00Z", body: '{"ok":true}', mode: "500", bodyTruncated: true, signatureValid: false, statusCode: 500 }] });
  try {
    const [entry] = await client.fetchSandboxRequests("workspace-1", false);
    assert.equal(entry.body, '{"ok":true}');
    assert.equal(entry.mode, "500");
    assert.equal(entry.bodyTruncated, true);
    assert.equal(entry.signatureValid, false);
    assert.equal(entry.responseStatus, 500);
  } finally { globalThis.fetch = original; }
});
