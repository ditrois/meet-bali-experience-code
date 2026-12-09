import { describe, it, expect } from "vitest";
import {
  getTour,
  getToursByCategory,
  getAllTours,
  getFeaturedTours,
  getCategories,
  getCategory,
} from "~/lib/catalog.server";
import { testEnv, seedCategory, seedTour, uniqueSlug } from "../helpers";

describe("catalog", () => {
  it("decodes JSON array columns into arrays", async () => {
    const env = testEnv();
    const { slug } = await seedTour({
      highlights: JSON.stringify(["a", "b", "c"]),
      includes: JSON.stringify(["x"]),
      excludes: JSON.stringify([]),
      images: JSON.stringify(["/1.jpg", "/2.jpg"]),
    });
    const t = await getTour(env, slug, "en");
    expect(t).not.toBeNull();
    expect(t!.highlights).toEqual(["a", "b", "c"]);
    expect(t!.includes).toEqual(["x"]);
    expect(t!.excludes).toEqual([]);
    expect(t!.images).toEqual(["/1.jpg", "/2.jpg"]);
  });

  it("returns null for a missing tour", async () => {
    expect(await getTour(testEnv(), "missing", "en")).toBeNull();
  });

  it("returns Indonesian content when present and falls back to English when blank", async () => {
    const env = testEnv();
    const { slug } = await seedTour({
      title: "Sunrise Hike",
      titleId: "Pendakian Matahari Terbit",
      overview: "An English overview",
      overviewId: null, // blank → should fall back to English
      highlights: JSON.stringify(["EN one"]),
      highlightsId: JSON.stringify(["ID satu"]),
    });
    const id = await getTour(env, slug, "id");
    expect(id!.title).toBe("Pendakian Matahari Terbit"); // localized
    expect(id!.overview).toBe("An English overview"); // fallback
    expect(id!.highlights).toEqual(["ID satu"]);

    const en = await getTour(env, slug, "en");
    expect(en!.title).toBe("Sunrise Hike");
    expect(en!.highlights).toEqual(["EN one"]);
  });

  it("lists active tours in a category ordered by price ascending, excluding inactive", async () => {
    const env = testEnv();
    const cat = await seedCategory(uniqueSlug("cat"), "Cat");
    await seedTour({ categorySlug: cat, slug: uniqueSlug(), priceIdr: 900000 });
    await seedTour({ categorySlug: cat, slug: uniqueSlug(), priceIdr: 300000 });
    await seedTour({ categorySlug: cat, slug: uniqueSlug(), priceIdr: 600000 });
    await seedTour({ categorySlug: cat, slug: uniqueSlug(), priceIdr: 100000, active: false });

    const list = await getToursByCategory(env, cat, "en");
    expect(list.map((t) => t.priceIdr)).toEqual([300000, 600000, 900000]);
    expect(list.every((t) => t.priceIdr !== 100000)).toBe(true); // inactive excluded
  });

  it("lists every active tour across categories, excluding inactive", async () => {
    const env = testEnv();
    const a = await seedCategory(uniqueSlug("cat"), "Cat A");
    const b = await seedCategory(uniqueSlug("cat"), "Cat B");
    const t1 = await seedTour({ categorySlug: a, slug: uniqueSlug() });
    const t2 = await seedTour({ categorySlug: b, slug: uniqueSlug() });
    const inactive = await seedTour({ categorySlug: a, slug: uniqueSlug(), active: false });

    const slugs = (await getAllTours(env, "en")).map((t) => t.slug);
    expect(slugs).toContain(t1.slug);
    expect(slugs).toContain(t2.slug); // spans multiple categories
    expect(slugs).not.toContain(inactive.slug); // inactive excluded
  });

  it("returns only featured tours", async () => {
    const env = testEnv();
    const cat = await seedCategory(uniqueSlug("cat"), "Cat");
    await seedTour({ categorySlug: cat, slug: uniqueSlug(), featured: true, priceIdr: 111111 });
    await seedTour({ categorySlug: cat, slug: uniqueSlug(), featured: false });

    const featured = await getFeaturedTours(env, "en", 10);
    expect(featured.length).toBeGreaterThanOrEqual(1);
    expect(featured.every((t) => t.featured)).toBe(true);
  });

  it("reads categories and a single category", async () => {
    const env = testEnv();
    const slug = uniqueSlug("cat");
    await seedCategory(slug, "Lookup Category");
    const all = await getCategories(env, "en");
    expect(all.some((c) => c.slug === slug)).toBe(true);
    const one = await getCategory(env, slug, "en");
    expect(one!.name).toBe("Lookup Category");
  });
});
