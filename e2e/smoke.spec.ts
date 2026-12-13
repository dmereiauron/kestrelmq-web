import { expect, test } from "@playwright/test";

test("signed-out visitors can navigate between sign-in and registration", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Register", exact: true }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.locator("#register-email")).toBeVisible();
  await expect(page.locator("#login-email")).toBeHidden();
  await page.getByRole("tab", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("unknown routes show the application 404 with a way back", async ({ page }) => {
  const response = await page.goto("/e2e-missing-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This route leads nowhere." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to dashboard" })).toHaveAttribute(
    "href",
    "/dashboard/deliveries",
  );
});
