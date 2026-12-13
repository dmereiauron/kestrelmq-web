import { expect, test, type Page } from "@playwright/test";

async function expectPageFits(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth
  )).toBe(0);
}

test("live delivery values fit desktop and mobile and copy without truncation", async ({ page, context }) => {
  test.setTimeout(90000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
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
  const event = "layout.test";
  const payload = { link: "https://example.com/" + "x".repeat(512) };
  const integration = await page.request.post(api + "/integrations", {
    headers, data: { name: "Layout", channel: "WEBHOOK", provider: "CUSTOM_WEBHOOK", credentials: { url } },
  });
  await expect(integration).toBeOK();
  await expect(await page.request.post(api + "/rules", {
    headers, data: { eventName: event, integrationId: (await integration.json()).id },
  })).toBeOK();
  const key = await page.request.post(`${api}/workspaces/${workspace}/api-keys`, {
    headers, data: { name: "Layout test" },
  });
  await expect(key).toBeOK();
  const { apiKey } = await key.json();
  await expect(await page.request.post(api + "/events", {
    headers: { "x-api-key": apiKey }, data: { event, payload },
  })).toBeOK();

  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const [path, name] of [
      ["settings", "Settings & Team"],
      ["schemas", "Event Schemas"],
      ["inbound", "Inbound Webhook Sources"],
      ["settings/billing", "Billing"],
    ]) {
      await page.goto("/dashboard/" + path);
      await expect(page.getByRole("heading", { name, exact: true, level: 2 })).toBeVisible();
      await expectPageFits(page);
    }
    await page.goto("/dashboard/deliveries");
    const copy = page.getByRole("button", { name: "Copy delivery ID" });
    await expect(copy).toBeVisible();
    await expectPageFits(page);
    await copy.click();
    await expect(copy).toHaveText("Copied!");
    const id = await clipboard();
    expect(id).toMatch(/^[a-f0-9-]{36}$/);
    await page.getByRole("button", { name: "Inspect", exact: true }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText(payload.link, { exact: false })).toBeVisible();
    await expectPageFits(page);
    const json = drawer.getByRole("button", { name: /Copy events/ });
    await json.click();
    await expect(json).toHaveText("Copied!");
    expect(JSON.parse(await clipboard())).toEqual(payload);
    await drawer.getByRole("button", { name: "Copy delivery ID" }).click();
    expect(await clipboard()).toBe(id);
    await page.goto("/dashboard/rules");
    await page.getByRole("tab", { name: /Integrations/ }).click();
    const sandbox = page.getByRole("button", { name: "Copy sandbox URL" });
    await sandbox.click();
    await expect(sandbox).toHaveText("Copied!");
    expect(await clipboard()).toBe(url);
    await expectPageFits(page);
  }

  // Chromium allows user-initiated writes by default. Explicitly deny them.
  const cdp = await context.newCDPSession(page);
  const { targetInfo } = await cdp.send("Target.getTargetInfo");
  await cdp.send("Browser.setPermission", {
    browserContextId: targetInfo.browserContextId,
    permission: { name: "clipboard-write", allowWithoutGesture: false },
    setting: "denied",
    origin: new URL(page.url()).origin,
  });
  await page.getByRole("button", { name: "Copy sandbox URL" }).click();
  await expect(page.getByText("Could not copy to clipboard")).toBeVisible();
});
