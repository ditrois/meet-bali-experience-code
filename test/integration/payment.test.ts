import { describe, it, expect } from "vitest";
import { eq, desc } from "drizzle-orm";
import { getDb, bookings, payments } from "~/db";
import { markBookingPaid, markBookingFailed } from "~/lib/payment.server";
import { reserveSeats, bookedSeats } from "~/lib/booking.server";
import { testEnv, seedTour, seedBooking, seedPayment, futureDate } from "../helpers";

describe("markBookingPaid", () => {
  it("marks the booking paid, stamps paidAt, and settles the payment", async () => {
    const env = testEnv();
    const { id } = await seedBooking({ status: "pending" });
    await seedPayment(id, { status: "pending" });

    const ok = await markBookingPaid(env, id, { payload: { status: "PAID" } });
    expect(ok).toBe(true);

    const db = getDb(env);
    const b = await db.query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("paid");
    expect(b!.paidAt).toBeGreaterThan(0);

    const p = await db.query.payments.findFirst({
      where: eq(payments.bookingId, id),
      orderBy: [desc(payments.createdAt)],
    });
    expect(p!.status).toBe("paid");
  });

  it("is idempotent (a second PAID callback is a no-op)", async () => {
    const env = testEnv();
    const { id } = await seedBooking({ status: "pending" });
    await seedPayment(id);
    await markBookingPaid(env, id);
    const firstPaidAt = (
      await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) })
    )!.paidAt;

    const ok = await markBookingPaid(env, id);
    expect(ok).toBe(true);
    const again = (
      await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) })
    )!.paidAt;
    expect(again).toBe(firstPaidAt);
  });

  it("returns false for an unknown booking", async () => {
    expect(await markBookingPaid(testEnv(), "nope")).toBe(false);
  });
});

describe("markBookingFailed", () => {
  it("expires the booking and releases held seats", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    await reserveSeats(env, slug, date, 4, 10);
    const { id } = await seedBooking({ tourSlug: slug, date, pax: 4, status: "pending" });

    await markBookingFailed(env, id, "expired");

    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("expired");
    expect(await bookedSeats(env, slug, date)).toBe(0);
  });

  it("never downgrades an already-paid booking", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    await reserveSeats(env, slug, date, 2, 10);
    const { id } = await seedBooking({ tourSlug: slug, date, pax: 2, status: "paid" });

    await markBookingFailed(env, id, "expired");

    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("paid");
    expect(await bookedSeats(env, slug, date)).toBe(2); // seats kept
  });
});
