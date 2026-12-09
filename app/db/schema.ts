import { sqliteTable, text, integer, real, primaryKey, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/** Experience categories (Adventure, Honeymoon, Culinary, ...). */
export const categories = sqliteTable("categories", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(), // English
  tagline: text("tagline"),
  description: text("description"),
  // Indonesian translations (nullable — fall back to English when empty)
  nameId: text("name_id"),
  taglineId: text("tagline_id"),
  descriptionId: text("description_id"),
  heroImage: text("hero_image"),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** A bookable experience / tour package. */
export const tours = sqliteTable(
  "tours",
  {
    slug: text("slug").primaryKey(),
    categorySlug: text("category_slug")
      .notNull()
      .references(() => categories.slug),
    title: text("title").notNull(), // English
    overview: text("overview").notNull().default(""),
    // JSON-encoded string arrays
    highlights: text("highlights").notNull().default("[]"),
    includes: text("includes").notNull().default("[]"),
    excludes: text("excludes").notNull().default("[]"),
    // Indonesian translations (nullable — fall back to English when empty)
    titleId: text("title_id"),
    overviewId: text("overview_id"),
    highlightsId: text("highlights_id"),
    includesId: text("includes_id"),
    excludesId: text("excludes_id"),
    // Price in whole Indonesian Rupiah (IDR has no minor unit in practice).
    priceIdr: integer("price_idr").notNull(),
    // What the price is per: "person" | "pax" | "couple"
    priceUnit: text("price_unit").notNull().default("person"),
    durationHours: text("duration_hours"),
    // Default daily capacity (in units of priceUnit) for book-any-date availability.
    maxPerDay: integer("max_per_day").notNull().default(20),
    // Minimum notice before the selected date, in hours.
    leadTimeHours: integer("lead_time_hours").notNull().default(24),
    heroImage: text("hero_image"),
    images: text("images").notNull().default("[]"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at").notNull().default(0),
  },
  (t) => [index("tours_category_idx").on(t.categorySlug)],
);

/** Per-date overrides for a tour (blackout dates, special capacity/price). */
export const tourAvailability = sqliteTable(
  "tour_availability",
  {
    tourSlug: text("tour_slug")
      .notNull()
      .references(() => tours.slug),
    date: text("date").notNull(), // YYYY-MM-DD
    capacityOverride: integer("capacity_override"),
    priceOverride: integer("price_override"),
    isBlackout: integer("is_blackout", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.tourSlug, t.date] })],
);

/**
 * Atomic per-day seat counter — the single source of truth against overselling.
 * Seats are incremented with a conditional UPDATE (see lib/booking.server.ts).
 */
export const tourDayInventory = sqliteTable(
  "tour_day_inventory",
  {
    tourSlug: text("tour_slug")
      .notNull()
      .references(() => tours.slug),
    date: text("date").notNull(), // YYYY-MM-DD
    booked: integer("booked").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.tourSlug, t.date] })],
);

export type BookingStatus = "pending" | "paid" | "expired" | "cancelled" | "failed";

/** A customer booking (book-any-date). */
export const bookings = sqliteTable(
  "bookings",
  {
    id: text("id").primaryKey(), // uuid
    tourSlug: text("tour_slug")
      .notNull()
      .references(() => tours.slug),
    tourTitle: text("tour_title").notNull(), // snapshot
    date: text("date").notNull(), // YYYY-MM-DD
    pax: integer("pax").notNull(),
    unitAmount: integer("unit_amount").notNull(), // IDR per unit at time of booking
    totalAmount: integer("total_amount").notNull(), // IDR
    currency: text("currency").notNull().default("IDR"),
    status: text("status").$type<BookingStatus>().notNull().default("pending"),
    customerName: text("customer_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    country: text("country"),
    hotelPickup: text("hotel_pickup"),
    notes: text("notes"),
    createdAt: integer("created_at").notNull(),
    expiresAt: integer("expires_at").notNull(),
    paidAt: integer("paid_at"),
  },
  (t) => [
    index("bookings_status_idx").on(t.status),
    index("bookings_tour_date_idx").on(t.tourSlug, t.date),
  ],
);

/** Payment attempt for a booking (Xendit). */
export const payments = sqliteTable(
  "payments",
  {
    id: text("id").primaryKey(), // uuid
    bookingId: text("booking_id")
      .notNull()
      .references(() => bookings.id),
    provider: text("provider").notNull().default("xendit"),
    // Xendit invoice id
    providerRef: text("provider_ref"),
    // our external_id sent to Xendit (== bookingId)
    externalId: text("external_id").notNull(),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull().default("IDR"),
    status: text("status").notNull().default("pending"),
    checkoutUrl: text("checkout_url"),
    rawPayload: text("raw_payload"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [index("payments_booking_idx").on(t.bookingId)],
);

export const schema = {
  categories,
  tours,
  tourAvailability,
  tourDayInventory,
  bookings,
  payments,
};
