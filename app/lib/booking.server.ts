import { eq, and } from "drizzle-orm";
import { getDb, tours, tourAvailability } from "../db";

export const HOLD_MINUTES = 30;

export type CapacityInfo = {
  capacity: number;
  unitPrice: number;
  blackout: boolean;
};

/** Resolve the effective capacity and unit price for a tour on a given date. */
export async function resolveCapacity(
  env: Env,
  tourSlug: string,
  date: string,
): Promise<CapacityInfo | null> {
  const db = getDb(env);
  const tour = await db.query.tours.findFirst({ where: eq(tours.slug, tourSlug) });
  if (!tour || !tour.active) return null;

  const override = await db.query.tourAvailability.findFirst({
    where: and(eq(tourAvailability.tourSlug, tourSlug), eq(tourAvailability.date, date)),
  });

  return {
    capacity: override?.capacityOverride ?? tour.maxPerDay,
    unitPrice: override?.priceOverride ?? tour.priceIdr,
    blackout: override?.isBlackout ?? false,
  };
}

/**
 * Atomically reserve `pax` seats for a tour/date. Returns true on success.
 * Relies on SQLite's single-statement atomicity — the conditional UPDATE only
 * succeeds when capacity remains, so two concurrent buyers can never oversell.
 */
export async function reserveSeats(
  env: Env,
  tourSlug: string,
  date: string,
  pax: number,
  capacity: number,
): Promise<boolean> {
  await env.DB.prepare(
    "INSERT OR IGNORE INTO tour_day_inventory (tour_slug, date, booked) VALUES (?, ?, 0)",
  )
    .bind(tourSlug, date)
    .run();

  const res = await env.DB.prepare(
    "UPDATE tour_day_inventory SET booked = booked + ?1 WHERE tour_slug = ?2 AND date = ?3 AND booked + ?1 <= ?4",
  )
    .bind(pax, tourSlug, date, capacity)
    .run();

  return res.meta.changes === 1;
}

/** Return reserved seats to the pool (on expiry, cancellation, or failed payment). */
export async function releaseSeats(
  env: Env,
  tourSlug: string,
  date: string,
  pax: number,
): Promise<void> {
  await env.DB.prepare(
    "UPDATE tour_day_inventory SET booked = MAX(0, booked - ?1) WHERE tour_slug = ?2 AND date = ?3",
  )
    .bind(pax, tourSlug, date)
    .run();
}

/** Seats already booked for a tour/date (for an "X spots left" display). */
export async function bookedSeats(env: Env, tourSlug: string, date: string): Promise<number> {
  const row = await env.DB.prepare(
    "SELECT booked FROM tour_day_inventory WHERE tour_slug = ? AND date = ?",
  )
    .bind(tourSlug, date)
    .first<{ booked: number }>();
  return row?.booked ?? 0;
}
