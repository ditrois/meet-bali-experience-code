import { test, expect } from "@playwright/test";

test.describe("browsing", () => {
  test("home page shows hero, categories, and featured experiences", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Meet Bali Experience/);
    await expect(page.getByRole("heading", { name: /Experience the soul of Bali/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Choose your experience" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Signature experiences" })).toBeVisible();
    // 8 category cards link out to /experiences/*
    const catLinks = page.locator('a[href^="/experiences/"]');
    expect(await catLinks.count()).toBeGreaterThanOrEqual(8);
  });

  test("navigates home → category → tour detail", async ({ page }) => {
    await page.goto("/");
    await page.locator('a[href="/experiences/culinary"]').first().click();
    await expect(page.getByRole("heading", { name: "Culinary Experience" })).toBeVisible();

    await page.locator('a[href^="/tour/"]').first().click();
    await expect(page.locator("aside form")).toBeVisible();
    await expect(page.getByRole("button", { name: /Book & Pay/i })).toBeVisible();
    await expect(page.getByText(/Rp\s?[\d.]+/).first()).toBeVisible();
  });

  test("tour detail has SEO title and gallery", async ({ page }) => {
    await page.goto("/tour/balinese-cooking-class-experience");
    await expect(page).toHaveTitle(/Balinese Cooking Class Experience/);
    await expect(page.getByRole("heading", { name: "Balinese Cooking Class Experience" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Highlights" })).toBeVisible();
    await expect(page.locator("img").first()).toBeVisible();
  });

  test("tour gallery shows full (uncropped) images with thumbnails", async ({ page }) => {
    await page.goto("/tour/cycling-tour-experience");
    // Main gallery images are never cropped (object-contain)
    const galleryImg = page.locator('img[alt*="photo 1"]');
    await expect(galleryImg).toBeVisible();
    await expect(galleryImg).toHaveClass(/object-contain/);
    // Thumbnail navigation present for multi-photo tours
    await expect(page.getByRole("button", { name: /Go to photo/ }).first()).toBeVisible();
  });

  test("static pages render", async ({ page }) => {
    for (const [path, heading] of [
      ["/about", "About Meet Bali Experience"],
      ["/terms", "Terms & Conditions"],
      ["/contact", "Get in touch"],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    }
  });

  test("unknown route shows a 404", async ({ page }) => {
    const res = await page.goto("/tour/this-does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByText(/not found/i).first()).toBeVisible();
  });
});
