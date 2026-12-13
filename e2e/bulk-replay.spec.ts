import { expect, test } from "@playwright/test";

test("replay failed deliveries after repairing a broken webhook transform", async ({ page, request: anonymous }) => {
  test.setTimeout(60000);
  await page.goto("/register");
  await page.locator("#register-email").fill(crypto.randomUUID() + "@example.com");
  await page.locator("#register-password").fill(crypto.randomUUID() + "A!");
  const session = page.waitForRequest(r => r.url().includes("/v1/deliveries") && r.method() === "GET");
  await page.locator("button[type=submit]").click();
  const request = await session;
  const workspace = request.headers()["x-workspace-id"];
  expect(workspace).toBeTruthy();
  const headers = {
    authorization: request.headers().authorization,
    "x-workspace-id": workspace,
    "x-kestrelmq-client": "dashboard",
  };
  const api = request.url().split("/deliveries")[0];
  const url = `${api}/sandbox/sink/${workspace}`;
  const event = "replay.test";
  const payload = { value: "hello" };
  const integration = await page.request.post(api + "/integrations", {
    headers, data: { name: "Replay", channel: "WEBHOOK", provider: "CUSTOM_WEBHOOK", credentials: { url } },
  });
  await expect(integration).toBeOK();
  const rule = await page.request.post(api + "/rules", {
    headers, data: { eventName: event, payloadTransform: '{"value":{{payload.value}} invalid}', integrationId: (await integration.json()).id },
  });
  await expect(rule).toBeOK();
  const key = await page.request.post(`${api}/workspaces/${workspace}/api-keys`, {
    headers, data: { name: "Replay test" },
  });
  await expect(key).toBeOK();
  const { apiKey } = await key.json();
  await expect(await page.request.post(api + "/events", {
    headers: { "x-api-key": apiKey }, data: { event, payload },
  })).toBeOK();

  const endpoint = api + "/deliveries/replay-failed";
  const denied = await anonymous.post("/api/v1/deliveries/replay-failed", {
    headers: { "x-workspace-id": workspace }, data: {},
  });
  expect(denied.status()).toBe(401);
  const latest = async () => {
    const response = await page.request.get(api + "/deliveries", { headers });
    await expect(response).toBeOK();
    return (await response.json()).data[0];
  };
  await expect.poll(latest, { timeout: 15000 }).toMatchObject({ status: "FAILED" });
  const invalid = await page.request.post(endpoint, { headers, data: { eventName: "**" } });
  expect(invalid.status()).toBe(400);
  const missed = await page.request.post(endpoint, { headers, data: { eventName: "other.*" } });
  expect(await missed.json()).toEqual({ accepted: 0 });

  await expect(await page.request.patch(api + "/rules/" + (await rule.json()).id, {
    headers, data: { payloadTransform: null },
  })).toBeOK();
  await page.goto("/dashboard/deliveries");
  const action = page.getByRole("button", { name: "Replay All Failed" });
  page.once("dialog", dialog => dialog.accept());
  const result = page.waitForResponse(
    response => response.url().endsWith("/api/v1/deliveries/replay-failed"),
    { timeout: 15000 },
  );
  await action.click();
  const response = await result;
  expect(response.status()).toBe(202);
  expect(await response.json()).toEqual({ accepted: 1 });
  await expect.poll(latest, { timeout: 15000 }).toMatchObject({
    status: "DELIVERED", triggeredBy: "dashboard", attemptCount: 2,
  });
});
