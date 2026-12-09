import { sql, eq, desc, and } from "drizzle-orm";
import { getDb, bookings, tours, categories } from "../db";
import type { BookingStatus } from "../db/schema";

export async function getStats(env: Env) {
  const db = getDb(env);
  const byStatus = await db
    .select({ status: bookings.status, count: sql<number>`count(*)`, sum: sql<number>`coalesce(sum(${bookings.totalAmount}),0)` })
    .from(bookings)
    .groupBy(bookings.status);

  const counts: Record<string, number> = {};
  let revenue = 0;
  let totalBookings = 0;
  for (const r of byStatus) {
    counts[r.status] = Number(r.count);
    totalBookings += Number(r.count);
    if (r.status === "paid") revenue += Number(r.sum);
  }

  const [{ count: tourCount }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(tours);

  const recent = await db
    .select()
    .from(bookings)
    .orderBy(desc(bookings.createdAt))
    .limit(8);

  return {
    counts,
    revenue,
    totalBookings,
    tourCount: Number(tourCount),
    recent,
  };
}

export async function listBookings(env: Env, status?: string) {
  const db = getDb(env);
  const q = db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(200);
  if (status && status !== "all") {
    return q.where(eq(bookings.status, status as BookingStatus));
  }
  return q;
}

export async function listToursWithCategory(env: Env) {
  const db = getDb(env);
  return db
    .select({
      slug: tours.slug,
      title: tours.title,
      categorySlug: tours.categorySlug,
      categoryName: categories.name,
      priceIdr: tours.priceIdr,
      priceUnit: tours.priceUnit,
      active: tours.active,
      featured: tours.featured,
      maxPerDay: tours.maxPerDay,
    })
    .from(tours)
    .leftJoin(categories, eq(tours.categorySlug, categories.slug))
    .orderBy(tours.categorySlug, tours.title);
}

function lines(value: FormDataEntryValue | null): string[] {
  return String(value ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export type TourFormResult =
  | { ok: true; values: typeof tours.$inferInsert }
  | { ok: false; errors: string[] };

export function parseTourForm(form: FormData, slug: string, createdAt: number): TourFormResult {
  const title = String(form.get("title") ?? "").trim();
  const categorySlug = String(form.get("categorySlug") ?? "").trim();
  const priceIdr = parseInt(String(form.get("priceIdr") ?? ""), 10);
  const maxPerDay = parseInt(String(form.get("maxPerDay") ?? "10"), 10);
  const leadTimeHours = parseInt(String(form.get("leadTimeHours") ?? "24"), 10);

  const errors: string[] = [];
  if (!title) errors.push("Title is required.");
  if (!categorySlug) errors.push("Category is required.");
  if (!Number.isFinite(priceIdr) || priceIdr <= 0) errors.push("A valid price (IDR) is required.");
  if (!Number.isFinite(maxPerDay) || maxPerDay <= 0) errors.push("Capacity per day must be positive.");
  if (errors.length) return { ok: false, errors };

  // Indonesian fields: store null when blank so the public site falls back to English.
  const titleId = String(form.get("titleId") ?? "").trim() || null;
  const overviewId = String(form.get("overviewId") ?? "").trim() || null;
  const listId = (key: string) => {
    const arr = lines(form.get(key));
    return arr.length ? JSON.stringify(arr) : null;
  };

  const values: typeof tours.$inferInsert = {
    slug,
    categorySlug,
    title,
    overview: String(form.get("overview") ?? "").trim(),
    highlights: JSON.stringify(lines(form.get("highlights"))),
    includes: JSON.stringify(lines(form.get("includes"))),
    excludes: JSON.stringify(lines(form.get("excludes"))),
    titleId,
    overviewId,
    highlightsId: listId("highlightsId"),
    includesId: listId("includesId"),
    excludesId: listId("excludesId"),
    priceIdr,
    priceUnit: String(form.get("priceUnit") ?? "person"),
    durationHours: String(form.get("durationHours") ?? "").trim() || null,
    maxPerDay,
    leadTimeHours: Number.isFinite(leadTimeHours) ? leadTimeHours : 24,
    heroImage: String(form.get("heroImage") ?? "").trim() || null,
    images: JSON.stringify(lines(form.get("images"))),
    active: form.get("active") === "on",
    featured: form.get("featured") === "on",
    createdAt,
  };
  return { ok: true, values };
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
