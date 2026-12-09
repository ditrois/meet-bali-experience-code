import { test, expect } from "@playwright/test";

test.describe("internationalization (path-based)", () => {
  test("defaults to English at the root", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: /Experience the soul of Bali/i })).toBeVisible();
  });

  test("Indonesian lives under /id", async ({ page }) => {
    await page.goto("/id");
    await expect(page.locator("html")).toHaveAttribute("lang", "id");
    await expect(page.getByRole("heading", { name: /Rasakan jiwa Bali/i })).toBeVisible();

    await page.goto("/id/tour/balinese-cooking-class-experience");
    await expect(page.locator("html")).toHaveAttribute("lang", "id");
    await expect(page.getByRole("heading", { name: "Ringkasan" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Pesan & Bayar/i })).toBeVisible();
  });

  test("footer switcher moves between locales and preserves the page", async ({ page }) => {
    await page.goto("/tour/balinese-cooking-class-experience");
    const footer = page.locator("footer");
    // Switch to ID via the footer switcher
    await footer.getByRole("link", { name: "ID", exact: true }).click();
    await expect(page).toHaveURL(/\/id\/tour\/balinese-cooking-class-experience$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "id");
    // Back to EN
    await footer.getByRole("link", { name: "EN", exact: true }).click();
    await expect(page).toHaveURL(/\/tour\/balinese-cooking-class-experience$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("emits hreflang alternates (en, id, x-default)", async ({ page }) => {
    await page.goto("/tour/balinese-cooking-class-experience");
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      "href",
      /\/tour\/balinese-cooking-class-experience$/,
    );
    await expect(page.locator('link[rel="alternate"][hreflang="id"]')).toHaveAttribute(
      "href",
      /\/id\/tour\/balinese-cooking-class-experience$/,
    );
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
  });
});
