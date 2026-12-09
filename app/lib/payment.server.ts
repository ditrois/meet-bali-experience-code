import { eq, desc } from "drizzle-orm";
import { getDb, bookings, payments } from "../db";
import { releaseSeats } from "./booking.server";

/** Mark a booking paid (idempotent) and its latest payment settled. */
export async function markBookingPaid(
  env: Env,
  bookingId: string,
  meta: { dev?: boolean; payload?: unknown } = {},
): Promise<boolean> {
  const db = getDb(env);
  const booking = await db.query.bookings.findFirst({ where: eq(bookings.id, bookingId) });
  if (!booking) return false;
  if (booking.status === "paid") return true; // idempotent

  const now = Date.now();
  await db
    .update(bookings)
    .set({ status: "paid", paidAt: now })
    .where(eq(bookings.id, bookingId));

  const latest = await db.query.payments.findFirst({
    where: eq(payments.bookingId, bookingId),
    orderBy: [desc(payments.createdAt)],
  });
  if (latest) {
    await db
      .update(payments)
      .set({
        status: "paid",
        updatedAt: now,
        rawPayload: meta.payload ? JSON.stringify(meta.payload) : latest.rawPayload,
      })
      .where(eq(payments.id, latest.id));
  }
  return true;
}

/** Mark a booking failed/expired and release its held seats. */
export async function markBookingFailed(
  env: Env,
  bookingId: string,
  status: "expired" | "failed" | "cancelled" = "expired",
): Promise<void> {
  const db = getDb(env);
  const booking = await db.query.bookings.findFirst({ where: eq(bookings.id, bookingId) });
  if (!booking || booking.status === "paid") return;

  await db.update(bookings).set({ status }).where(eq(bookings.id, bookingId));
  await releaseSeats(env, booking.tourSlug, booking.date, booking.pax);

  const latest = await db.query.payments.findFirst({
    where: eq(payments.bookingId, bookingId),
    orderBy: [desc(payments.createdAt)],
  });
  if (latest) {
    await db
      .update(payments)
      .set({ status, updatedAt: Date.now() })
      .where(eq(payments.id, latest.id));
  }
}
