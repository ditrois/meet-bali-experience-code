import { test, expect } from "@playwright/test";

const PASSWORD = process.env.ADMIN_PASSWORD ?? "admin123";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/admin/login");
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /Sign in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.describe("admin", () => {
  test("guards admin routes when unauthenticated", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("rejects a wrong password", async ({ page }) => {
    await page.goto("/admin/login");
    await page.locator('input[name="password"]').fill("definitely-wrong");
    await page.getByRole("button", { name: /Sign in/i }).click();
    await expect(page.getByText(/Incorrect password/i)).toBeVisible();
  });

  test("logs in and shows the dashboard with stats", async ({ page }) => {
    await login(page);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("Revenue (paid)")).toBeVisible();
    await expect(page.getByText("Paid bookings")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent bookings" })).toBeVisible();
  });

  test("creates, edits (bilingual), and deletes an experience", async ({ page }) => {
    await login(page);
    await page.goto("/admin/tours/new");

    await page.locator('input[name="title"]').fill("E2E Test Experience");
    await page.locator('select[name="categorySlug"]').selectOption("adventure");
    await page.locator('input[name="priceIdr"]').fill("777000");
    await page.locator('input[name="titleId"]').fill("Pengalaman Uji E2E");
    await page.getByRole("button", { name: /Create experience/i }).click();

    // Redirects to the editor for the new slug
    await expect(page).toHaveURL(/\/admin\/tours\/e2e-test-experience/);

    // Appears in the list
    await page.goto("/admin/tours");
    await expect(page.getByRole("link", { name: "E2E Test Experience" })).toBeVisible();

    // It is now live on the public site
    await page.goto("/tour/e2e-test-experience");
    await expect(page.getByRole("heading", { name: "E2E Test Experience", level: 1 })).toBeVisible();

    // Indonesian title shows on the /id route
    await page.goto("/id/tour/e2e-test-experience");
    await expect(page.getByRole("heading", { name: "Pengalaman Uji E2E", level: 1 })).toBeVisible();

    // Delete it
    page.on("dialog", (d) => d.accept());
    await page.goto("/admin/tours/e2e-test-experience");
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page).toHaveURL(/\/admin\/tours$/);
    await expect(page.getByRole("link", { name: "E2E Test Experience" })).toHaveCount(0);
  });

  test("uploads a hero image to Cloudflare R2", async ({ page }) => {
    await login(page);
    await page.goto("/admin/tours/new");
    await page.locator('input[name="title"]').fill("Upload E2E Tour");
    await page.locator('select[name="categorySlug"]').selectOption("adventure");
    await page.locator('input[name="priceIdr"]').fill("500000");
    await page.locator('input[name="heroImageFile"]').setInputFiles("public/images/logo.png");
    await page.getByRole("button", { name: /Create experience/i }).click();
    await expect(page).toHaveURL(/\/admin\/tours\/upload-e2e-tour/);

    // The public tour page now shows an R2-served hero image (/img/uploads/...)
    await page.goto("/tour/upload-e2e-tour");
    const hero = page.locator('img[src^="/img/uploads/"]').first();
    await expect(hero).toBeVisible();
    const heroSrc = await hero.getAttribute("src");
    expect(heroSrc).toMatch(/^\/img\/uploads\/.+\.(png|jpg|jpeg|webp|avif)$/);
    // And that image actually loads (200 from R2)
    const res = await page.request.get(heroSrc!);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image");

    // cleanup
    page.on("dialog", (d) => d.accept());
    await page.goto("/admin/tours/upload-e2e-tour");
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page).toHaveURL(/\/admin\/tours$/);
  });

  test("file pickers render as styled buttons, not bare text", async ({ page }) => {
    await login(page);
    await page.goto("/admin/tours/new");
    // The native "Choose file" button is styled (brand jungle-700), not left as plain text.
    const fileBtnBg = await page
      .locator('input[name="heroImageFile"]')
      .evaluate((el) => getComputedStyle(el, "::file-selector-button").backgroundColor);
    expect(fileBtnBg).toBe("rgb(34, 84, 58)");
  });

  test("creates and deletes a category", async ({ page }) => {
    await login(page);
    await page.goto("/admin/categories");
    await page.getByText("+ New category").click();
    await page.locator('form input[name="name"]').first().fill("E2E Category");
    await page.locator('form input[name="slug"]').first().fill("e2e-category");
    await page.getByRole("button", { name: "Create category" }).click();

    await expect(page.getByText("/e2e-category")).toBeVisible();

    // Delete it (no experiences → FK guard allows). The details auto-opens after create.
    page.on("dialog", (d) => d.accept());
    const block = page.locator("details", { hasText: "/e2e-category" });
    await block.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText("/e2e-category")).toHaveCount(0);
  });

  test("bookings page loads with status filters", async ({ page }) => {
    await login(page);
    await page.goto("/admin/bookings");
    await expect(page.getByRole("heading", { name: "Bookings" })).toBeVisible();
    await expect(page.getByRole("button", { name: "paid", exact: true })).toBeVisible();
  });
});
