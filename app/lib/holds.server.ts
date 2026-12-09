import { and, eq, lt } from "drizzle-orm";
import { getDb, bookings } from "../db";
import { releaseSeats } from "./booking.server";

/**
 * Release seats held by unpaid bookings whose hold has expired.
 * Invoked by the Cloudflare Cron Trigger (see workers/app.ts).
 */
export async function releaseExpiredHolds(env: Env): Promise<number> {
  const db = getDb(env);
  const now = Date.now();

  const expired = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.status, "pending"), lt(bookings.expiresAt, now)));

  for (const b of expired) {
    await db.update(bookings).set({ status: "expired" }).where(eq(bookings.id, b.id));
    await releaseSeats(env, b.tourSlug, b.date, b.pax);
  }

  return expired.length;
}
