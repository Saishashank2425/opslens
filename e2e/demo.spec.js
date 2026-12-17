import { test, expect } from "@playwright/test";

test("a reviewer can consolidate alerts, recover, refresh and reset", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith("/api/") && (!response.ok() || !/^\/api\/(demo|health)\b/.test(path))) {
      errors.push([path, response.status()]);
    }
  });
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const rows = page.locator(".demo-history-row");
  await page.goto("/app");
  await expect(page.getByText("Payment worker CPU saturation").first()).toBeVisible();
  await click("Services");
  await page.getByRole("searchbox").fill("PostgreSQL");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await click("Incidents");
  await expect(page.getByText("Payment worker CPU saturation").first()).toBeVisible();
  await click("Demo");
  await expect(rows).toHaveCount(4);
  await click("Simulate failure");
  await expect(rows).toHaveCount(5);
  await click("Generate duplicate alert");
  await expect(page.locator(".demo-incident-summary")).toContainText("2 alert occurrences");
  await click("Recommend remediation");
  await click("Approve simulated action");
  await click("Execute simulated recovery");
  await click("Simulate healthy verification");
  await expect(page.getByText("Health verification passed; the demo incident is resolved.", { exact: true })).toBeVisible();
  await page.reload();
  const recovered = rows.filter({ hasText: "Database connectivity failure" });
  await expect(recovered).toContainText("resolved");
  await expect(recovered).toContainText("2 occurrences");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await click("Reset demo");
  await click("Cancel");
  await expect(rows).toHaveCount(5);
  await click("Reset demo");
  await click("Confirm reset");
  await expect(rows).toHaveCount(4);
  await expect(recovered).toHaveCount(0);
  expect(errors).toEqual([]);
});
