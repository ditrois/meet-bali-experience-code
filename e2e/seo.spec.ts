import { test, expect } from "@playwright/test";

test.describe("SEO", () => {
  test("robots.txt allows crawling and points to the sitemap", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("User-agent: *");
    expect(body).toContain("Disallow: /admin");
    expect(body).toMatch(/Sitemap:\s+https?:\/\/.+\/sitemap\.xml/);
  });

  test("sitemap.xml lists tours/categories in both locales with hreflang + lastmod", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("xml");
    const body = await res.text();
    expect(body).toContain("<urlset");
    expect(body).toContain("/experiences/honeymoon");
    expect(body).toContain("/id/experiences/honeymoon"); // Indonesian URL
    expect(body).toContain("/tour/balinese-cooking-class-experience");
    expect(body).toContain('xhtml:link rel="alternate" hreflang="id"'); // hreflang cluster
    expect(body).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    expect(body).toContain("<image:image>"); // tour image entries
  });

  test("tour page emits canonical, Open Graph, and Product JSON-LD", async ({ page }) => {
    await page.goto("/tour/balinese-cooking-class-experience");

    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute("href", /\/tour\/balinese-cooking-class-experience$/);

    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Balinese Cooking Class/);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "product");
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const joined = ld.join("\n");
    expect(joined).toContain('"@type":"Product"');
    expect(joined).toContain('"priceCurrency":"IDR"');
    expect(joined).toContain('"@type":"BreadcrumbList"');
  });

  test("home emits Organization JSON-LD + a sized OG share image", async ({ page }) => {
    await page.goto("/");
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n");
    expect(ld).toContain('"@type":"TravelAgency"');
    expect(ld).toContain('"@type":"WebSite"');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /og-default\.jpg$/);
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");
  });
});
