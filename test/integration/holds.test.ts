import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { getDb, bookings } from "~/db";
import { releaseExpiredHolds } from "~/lib/holds.server";
import { reserveSeats, bookedSeats } from "~/lib/booking.server";
import { testEnv, seedTour, seedBooking, futureDate } from "../helpers";

describe("releaseExpiredHolds", () => {
  it("expires unpaid holds past their deadline and releases their seats", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    await reserveSeats(env, slug, date, 3, 10);

    const { id } = await seedBooking({
      tourSlug: slug,
      date,
      pax: 3,
      status: "pending",
      expiresAt: Date.now() - 1000, // already expired
    });

    const released = await releaseExpiredHolds(env);
    expect(released).toBeGreaterThanOrEqual(1);

    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("expired");
    expect(await bookedSeats(env, slug, date)).toBe(0);
  });

  it("leaves still-valid holds untouched", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    await reserveSeats(env, slug, date, 2, 10);
    const { id } = await seedBooking({
      tourSlug: slug,
      date,
      pax: 2,
      status: "pending",
      expiresAt: Date.now() + 60 * 60_000, // valid for an hour
    });

    await releaseExpiredHolds(env);

    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("pending");
    expect(await bookedSeats(env, slug, date)).toBe(2);
  });

  it("ignores paid bookings even if expiresAt is in the past", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    await reserveSeats(env, slug, date, 1, 10);
    const { id } = await seedBooking({
      tourSlug: slug,
      date,
      pax: 1,
      status: "paid",
      expiresAt: Date.now() - 5000,
    });

    await releaseExpiredHolds(env);

    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("paid");
    expect(await bookedSeats(env, slug, date)).toBe(1); // not released
  });
});
