import { test, expect } from "@playwright/test";

function futureDate(daysAhead = 30) {
  return new Date(Date.now() + daysAhead * 86400_000).toISOString().slice(0, 10);
}

test.describe("booking flow", () => {
  test("completes a booking end-to-end (book → hold → simulate payment → confirmed)", async ({
    page,
  }) => {
    await page.goto("/tour/balinese-cooking-class-experience");

    // Fill the booking widget
    await page.locator('input[name="date"]').fill(futureDate(30));
    await page.locator('input[name="customerName"]').fill("E2E Traveler");
    await page.locator('input[name="email"]').fill("e2e@example.com");
    await page.locator('input[name="phone"]').fill("+6281234567");
    await page.locator('input[name="hotelPickup"]').fill("Ubud Center");

    await page.getByRole("button", { name: /Book & Pay/i }).click();

    // Lands on the booking status page, awaiting payment
    await expect(page).toHaveURL(/\/booking\/[0-9a-f-]+/);
    await expect(page.getByRole("heading", { name: /Awaiting payment/i })).toBeVisible();
    await expect(page.getByText("Balinese Cooking Class Experience")).toBeVisible();
    await expect(page.getByText(/Rp\s?1\.100\.000/).first()).toBeVisible(); // 550k x 2

    // Simulate the payment webhook (dev mode)
    await page.getByRole("button", { name: /Simulate successful payment/i }).click();

    await expect(page.getByRole("heading", { name: /Booking confirmed/i })).toBeVisible();
  });

  test("guest count adjusts the displayed total", async ({ page }) => {
    await page.goto("/tour/balinese-cooking-class-experience");
    // default pax = 2 → total 1.100.000
    await expect(page.getByText(/Rp\s?1\.100\.000/).first()).toBeVisible();
    // increase to 3 → 1.650.000
    await page.getByRole("button", { name: "Increase" }).click();
    await expect(page.getByText(/Rp\s?1\.650\.000/).first()).toBeVisible();
  });

  test("the booking date cannot be earlier than the lead-time minimum", async ({ page }) => {
    await page.goto("/tour/balinese-cooking-class-experience");
    const min = await page.locator('input[name="date"]').getAttribute("min");
    expect(min).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // min must be at least tomorrow (24h lead time)
    expect(new Date(min!).getTime()).toBeGreaterThan(Date.now());
  });
});
