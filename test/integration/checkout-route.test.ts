import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { action } from "~/routes/checkout";
import { getDb, tourAvailability, bookings, payments } from "~/db";
import { reserveSeats, bookedSeats } from "~/lib/booking.server";
import { testEnv, seedTour, makeContext, futureDate } from "../helpers";

const DEV_ENV = () =>
  testEnv({ XENDIT_SECRET_KEY: "xnd_test_PLACEHOLDER", SITE_URL: "https://site" });

function postForm(slug: string, fields: Record<string, string>, env: Env) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return action({
    request: new Request(`https://site/tour/${slug}/checkout`, { method: "POST", body: fd }),
    context: makeContext(env) as any,
    params: { slug },
  } as any);
}

const VALID = {
  pax: "2",
  customerName: "Jane Traveler",
  email: "jane@example.com",
  phone: "+628123456",
};

describe("checkout action — validation", () => {
  it("rejects missing name, bad email, and bad phone", async () => {
    const env = DEV_ENV();
    const { slug } = await seedTour();
    const res: any = await postForm(slug, { ...VALID, date: futureDate(), customerName: "", email: "bad", phone: "" }, env);
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
    // No booking should have been created
    const rows = await getDb(env).select().from(bookings);
    expect(rows.length).toBe(0);
  });

  it("rejects a date inside the lead-time window", async () => {
    const env = DEV_ENV();
    const { slug } = await seedTour({ leadTimeHours: 48 });
    const res: any = await postForm(slug, { ...VALID, date: "2020-01-01" }, env);
    expect(res.ok).toBe(false);
    expect(res.errors.join(" ")).toMatch(/notice|date/i);
  });

  it("rejects a blackout date", async () => {
    const env = DEV_ENV();
    const { slug } = await seedTour();
    const date = futureDate(35);
    await getDb(env).insert(tourAvailability).values({ tourSlug: slug, date, isBlackout: true });
    const res: any = await postForm(slug, { ...VALID, date }, env);
    expect(res.ok).toBe(false);
    expect(res.errors.join(" ")).toMatch(/not available/i);
  });

  it("rejects pax above capacity", async () => {
    const env = DEV_ENV();
    const { slug } = await seedTour({ maxPerDay: 4 });
    const res: any = await postForm(slug, { ...VALID, pax: "9", date: futureDate() }, env);
    expect(res.ok).toBe(false);
    expect(res.errors.join(" ")).toMatch(/Maximum 4/);
  });

  it("rejects a date that just sold out", async () => {
    const env = DEV_ENV();
    const { slug } = await seedTour({ maxPerDay: 4 });
    const date = futureDate(36);
    await reserveSeats(env, slug, date, 4, 4); // fill it
    const res: any = await postForm(slug, { ...VALID, pax: "2", date }, env);
    expect(res.ok).toBe(false);
    expect(res.errors.join(" ")).toMatch(/sold out/i);
  });
});

describe("checkout action — success (dev payment mode)", () => {
  it("creates a pending booking, reserves seats, records a payment, and redirects", async () => {
    const env = DEV_ENV();
    const { slug } = await seedTour({ priceIdr: 550000, maxPerDay: 10 });
    const date = futureDate(37);

    const res: any = await postForm(
      slug,
      { ...VALID, pax: "2", date, hotelPickup: "Ubud", notes: "vegetarian" },
      env,
    );

    // It returns a redirect Response
    expect(res).toBeInstanceOf(Response);
    expect(res.status).toBe(302);
    const loc = res.headers.get("Location");
    expect(loc).toMatch(/\/booking\/[0-9a-f-]+\?dev=1/);

    const bookingId = loc!.split("/booking/")[1].split("?")[0];
    const db = getDb(env);
    const b = await db.query.bookings.findFirst({ where: eq(bookings.id, bookingId) });
    expect(b!.status).toBe("pending");
    expect(b!.pax).toBe(2);
    expect(b!.totalAmount).toBe(1100000); // 550000 * 2
    expect(b!.unitAmount).toBe(550000);
    expect(b!.hotelPickup).toBe("Ubud");
    expect(b!.notes).toBe("vegetarian");
    expect(b!.expiresAt).toBeGreaterThan(b!.createdAt);

    // Seats reserved
    expect(await bookedSeats(env, slug, date)).toBe(2);

    // Payment row created
    const p = await db.query.payments.findFirst({ where: eq(payments.bookingId, bookingId) });
    expect(p).toBeTruthy();
    expect(p!.amount).toBe(1100000);
  });

  it("uses the per-date price override for the total", async () => {
    const env = DEV_ENV();
    const { slug } = await seedTour({ priceIdr: 500000, maxPerDay: 10 });
    const date = futureDate(38);
    await getDb(env)
      .insert(tourAvailability)
      .values({ tourSlug: slug, date, priceOverride: 750000 });

    const res: any = await postForm(slug, { ...VALID, pax: "2", date }, env);
    const bookingId = res.headers.get("Location")!.split("/booking/")[1].split("?")[0];
    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, bookingId) });
    expect(b!.unitAmount).toBe(750000);
    expect(b!.totalAmount).toBe(1500000);
  });
});
