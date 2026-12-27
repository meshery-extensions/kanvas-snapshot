const { test, expect } = require("@playwright/test");

test("Login and logout test", async ({ page }) => {
  const { TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD } = process.env;
  expect(TEST_ADMIN_EMAIL, "TEST_ADMIN_EMAIL must be set").toBeTruthy();
  expect(TEST_ADMIN_PASSWORD, "TEST_ADMIN_PASSWORD must be set").toBeTruthy();

  await page.goto("https://cloud.layer5.io/login");
  await page.locator('input[name="identifier"]').fill(TEST_ADMIN_EMAIL);
  await page.locator('input[name="identifier"]').press("Tab");
  await page.locator('input[name="password"]').fill(TEST_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in with email" }).click();
  await page.getByRole("banner").locator("button").click();
  await page.locator("#simple-popover > .MuiBackdrop-root").click();
  await page.getByRole("banner").locator("button").click();
  await page.getByText("Logout").click();
  await page.waitForTimeout(5000);
});
