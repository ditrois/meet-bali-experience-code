import { eq, asc, desc } from "drizzle-orm";
import { getDb, categories, tours } from "../db";
import { pick, pickList, type Locale } from "./i18n";

export type Tour = {
  slug: string;
  categorySlug: string;
  title: string;
  overview: string;
  highlights: string[];
  includes: string[];
  excludes: string[];
  priceIdr: number;
  priceUnit: string;
  durationHours: string | null;
  maxPerDay: number;
  leadTimeHours: number;
  heroImage: string | null;
  images: string[];
  featured: boolean;
};

export type LocalizedCategory = {
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  heroImage: string | null;
  sortOrder: number;
};

function parseArr(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function decode(row: typeof tours.$inferSelect, locale: Locale): Tour {
  return {
    slug: row.slug,
    categorySlug: row.categorySlug,
    title: pick(row.title, row.titleId, locale),
    overview: pick(row.overview, row.overviewId, locale),
    highlights: parseArr(pickList(row.highlights, row.highlightsId, locale)),
    includes: parseArr(pickList(row.includes, row.includesId, locale)),
    excludes: parseArr(pickList(row.excludes, row.excludesId, locale)),
    priceIdr: row.priceIdr,
    priceUnit: row.priceUnit,
    durationHours: row.durationHours,
    maxPerDay: row.maxPerDay,
    leadTimeHours: row.leadTimeHours,
    heroImage: row.heroImage,
    images: parseArr(row.images),
    featured: row.featured,
  };
}

function decodeCategory(row: typeof categories.$inferSelect, locale: Locale): LocalizedCategory {
  return {
    slug: row.slug,
    name: pick(row.name, row.nameId, locale),
    tagline: row.tagline ? pick(row.tagline, row.taglineId, locale) : null,
    description: row.description ? pick(row.description, row.descriptionId, locale) : null,
    heroImage: row.heroImage,
    sortOrder: row.sortOrder,
  };
}

export async function getCategories(env: Env, locale: Locale): Promise<LocalizedCategory[]> {
  const db = getDb(env);
  const rows = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  return rows.map((r) => decodeCategory(r, locale));
}

export async function getCategory(
  env: Env,
  slug: string,
  locale: Locale,
): Promise<LocalizedCategory | null> {
  const db = getDb(env);
  const row = await db.query.categories.findFirst({ where: eq(categories.slug, slug) });
  return row ? decodeCategory(row, locale) : null;
}

export async function getToursByCategory(
  env: Env,
  categorySlug: string,
  locale: Locale,
): Promise<Tour[]> {
  const db = getDb(env);
  const rows = await db
    .select()
    .from(tours)
    .where(eq(tours.categorySlug, categorySlug))
    .orderBy(asc(tours.priceIdr));
  return rows.filter((r) => r.active).map((r) => decode(r, locale));
}

export async function getAllTours(env: Env, locale: Locale): Promise<Tour[]> {
  const db = getDb(env);
  const rows = await db.select().from(tours).orderBy(asc(tours.priceIdr));
  return rows.filter((r) => r.active).map((r) => decode(r, locale));
}

export async function getTour(env: Env, slug: string, locale: Locale): Promise<Tour | null> {
  const db = getDb(env);
  const row = await db.query.tours.findFirst({ where: eq(tours.slug, slug) });
  return row ? decode(row, locale) : null;
}

export async function getFeaturedTours(env: Env, locale: Locale, limit = 6): Promise<Tour[]> {
  const db = getDb(env);
  const rows = await db
    .select()
    .from(tours)
    .where(eq(tours.featured, true))
    .orderBy(desc(tours.priceIdr))
    .limit(limit);
  return rows.map((r) => decode(r, locale));
}
