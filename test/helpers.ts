import { env } from "cloudflare:workers";
import { getDb, categories, tours, bookings, payments } from "~/db";

/** A test Env with overridable secrets/vars (generated Env types vars as literals). */
export function testEnv(overrides: Record<string, unknown> = {}): Env {
  return { ...(env as unknown as Env), ...overrides } as Env;
}

let counter = 0;
export function uniqueSlug(prefix = "tour") {
  counter += 1;
  return `${prefix}-${counter}-${Math.floor(Date.now() % 100000)}`;
}

export async function seedCategory(slug = "cat-test", name = "Test Category") {
  const db = getDb(env as unknown as Env);
  await db
    .insert(categories)
    .values({ slug, name, tagline: "t", description: "d", heroImage: null, sortOrder: 0 })
    .onConflictDoNothing();
  return slug;
}

export async function seedTour(opts: Partial<typeof tours.$inferInsert> = {}) {
  const db = getDb(env as unknown as Env);
  const categorySlug = opts.categorySlug ?? (await seedCategory());
  const slug = opts.slug ?? uniqueSlug();
  const row: typeof tours.$inferInsert = {
    slug,
    categorySlug,
    title: opts.title ?? "Test Experience",
    overview: opts.overview ?? "An overview",
    highlights: opts.highlights ?? JSON.stringify(["h1", "h2"]),
    includes: opts.includes ?? JSON.stringify(["i1"]),
    excludes: opts.excludes ?? JSON.stringify(["e1"]),
    titleId: opts.titleId ?? null,
    overviewId: opts.overviewId ?? null,
    highlightsId: opts.highlightsId ?? null,
    includesId: opts.includesId ?? null,
    excludesId: opts.excludesId ?? null,
    priceIdr: opts.priceIdr ?? 500000,
    priceUnit: opts.priceUnit ?? "person",
    durationHours: opts.durationHours ?? "8 Hours",
    maxPerDay: opts.maxPerDay ?? 10,
    leadTimeHours: opts.leadTimeHours ?? 24,
    heroImage: opts.heroImage ?? "/images/x.jpg",
    images: opts.images ?? JSON.stringify(["/images/y.jpg"]),
    active: opts.active ?? true,
    featured: opts.featured ?? false,
    createdAt: opts.createdAt ?? 1,
  };
  await db.insert(tours).values(row);
  return { slug, categorySlug, row };
}

/** A date string far enough in the future to satisfy lead time. */
export function futureDate(daysAhead = 30) {
  return new Date(Date.now() + daysAhead * 86400_000).toISOString().slice(0, 10);
}

export async function seedBooking(opts: Partial<typeof bookings.$inferInsert> = {}) {
  const db = getDb(env as unknown as Env);
  const tourSlug = opts.tourSlug ?? (await seedTour()).slug;
  const id = opts.id ?? crypto.randomUUID();
  const now = Date.now();
  const row: typeof bookings.$inferInsert = {
    id,
    tourSlug,
    tourTitle: opts.tourTitle ?? "Test Experience",
    date: opts.date ?? futureDate(),
    pax: opts.pax ?? 2,
    unitAmount: opts.unitAmount ?? 500000,
    totalAmount: opts.totalAmount ?? 1000000,
    currency: "IDR",
    status: opts.status ?? "pending",
    customerName: opts.customerName ?? "Test Guest",
    email: opts.email ?? "guest@example.com",
    phone: opts.phone ?? "+628100",
    hotelPickup: opts.hotelPickup ?? null,
    notes: opts.notes ?? null,
    createdAt: opts.createdAt ?? now,
    expiresAt: opts.expiresAt ?? now + 30 * 60_000,
    paidAt: opts.paidAt ?? null,
  };
  await db.insert(bookings).values(row);
  return { id, tourSlug, row };
}

export async function seedPayment(bookingId: string, opts: Partial<typeof payments.$inferInsert> = {}) {
  const db = getDb(env as unknown as Env);
  const now = Date.now();
  await db.insert(payments).values({
    id: opts.id ?? crypto.randomUUID(),
    bookingId,
    provider: "xendit",
    providerRef: opts.providerRef ?? "inv_test",
    externalId: opts.externalId ?? bookingId,
    amount: opts.amount ?? 1000000,
    currency: "IDR",
    status: opts.status ?? "pending",
    checkoutUrl: opts.checkoutUrl ?? null,
    rawPayload: opts.rawPayload ?? null,
    createdAt: opts.createdAt ?? now,
    updatedAt: opts.updatedAt ?? now,
  });
}

/** Minimal ExecutionContext stub for invoking route actions/loaders directly. */
export function stubCtx(): ExecutionContext {
  return {
    waitUntil() {},
    passThroughOnException() {},
    props: {},
  } as unknown as ExecutionContext;
}

/** Build the AppLoadContext shape route handlers receive. */
export function makeContext(envOverride: Env) {
  return { cloudflare: { env: envOverride, ctx: stubCtx() } };
}
