import { describe, it, expect } from "vitest";
import { getDb, tourAvailability } from "~/db";
import {
  resolveCapacity,
  reserveSeats,
  releaseSeats,
  bookedSeats,
} from "~/lib/booking.server";
import { testEnv, seedTour, futureDate } from "../helpers";

describe("resolveCapacity", () => {
  it("uses the tour default when there is no override", async () => {
    const env = testEnv();
    const { slug } = await seedTour({ maxPerDay: 12, priceIdr: 700000 });
    const cap = await resolveCapacity(env, slug, futureDate());
    expect(cap).not.toBeNull();
    expect(cap!.capacity).toBe(12);
    expect(cap!.unitPrice).toBe(700000);
    expect(cap!.blackout).toBe(false);
  });

  it("applies capacity and price overrides", async () => {
    const env = testEnv();
    const { slug } = await seedTour({ maxPerDay: 12, priceIdr: 700000 });
    const date = futureDate(40);
    await getDb(env)
      .insert(tourAvailability)
      .values({ tourSlug: slug, date, capacityOverride: 3, priceOverride: 999000 });
    const cap = await resolveCapacity(env, slug, date);
    expect(cap!.capacity).toBe(3);
    expect(cap!.unitPrice).toBe(999000);
  });

  it("flags blackout dates", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate(41);
    await getDb(env)
      .insert(tourAvailability)
      .values({ tourSlug: slug, date, isBlackout: true });
    const cap = await resolveCapacity(env, slug, date);
    expect(cap!.blackout).toBe(true);
  });

  it("returns null for an inactive or missing tour", async () => {
    const env = testEnv();
    const { slug } = await seedTour({ active: false });
    expect(await resolveCapacity(env, slug, futureDate())).toBeNull();
    expect(await resolveCapacity(env, "does-not-exist", futureDate())).toBeNull();
  });
});

describe("reserveSeats / releaseSeats (anti-oversell)", () => {
  it("reserves seats and tracks the running count", async () => {
    const env = testEnv();
    const { slug } = await seedTour({ maxPerDay: 10 });
    const date = futureDate();
    expect(await reserveSeats(env, slug, date, 3, 10)).toBe(true);
    expect(await bookedSeats(env, slug, date)).toBe(3);
    expect(await reserveSeats(env, slug, date, 4, 10)).toBe(true);
    expect(await bookedSeats(env, slug, date)).toBe(7);
  });

  it("rejects a reservation that would exceed capacity", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    expect(await reserveSeats(env, slug, date, 8, 10)).toBe(true);
    expect(await reserveSeats(env, slug, date, 3, 10)).toBe(false); // 8+3 > 10
    expect(await bookedSeats(env, slug, date)).toBe(8); // unchanged
  });

  it("allows filling to exactly capacity", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    expect(await reserveSeats(env, slug, date, 6, 10)).toBe(true);
    expect(await reserveSeats(env, slug, date, 4, 10)).toBe(true); // 6+4 == 10
    expect(await reserveSeats(env, slug, date, 1, 10)).toBe(false); // full
    expect(await bookedSeats(env, slug, date)).toBe(10);
  });

  it("never oversells under concurrent reservations", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    const capacity = 5;
    // 4 concurrent requests for 2 seats each = demand of 8 against capacity 5.
    const results = await Promise.all(
      Array.from({ length: 4 }, () => reserveSeats(env, slug, date, 2, capacity)),
    );
    const granted = results.filter(Boolean).length;
    const booked = await bookedSeats(env, slug, date);
    expect(booked).toBeLessThanOrEqual(capacity);
    expect(booked).toBe(granted * 2);
  });

  it("releases seats back to the pool", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    await reserveSeats(env, slug, date, 5, 10);
    await releaseSeats(env, slug, date, 2);
    expect(await bookedSeats(env, slug, date)).toBe(3);
  });

  it("never drops the counter below zero on release", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const date = futureDate();
    await reserveSeats(env, slug, date, 1, 10);
    await releaseSeats(env, slug, date, 5);
    expect(await bookedSeats(env, slug, date)).toBe(0);
  });

  it("isolates counts per date", async () => {
    const env = testEnv();
    const { slug } = await seedTour();
    const d1 = futureDate(30);
    const d2 = futureDate(31);
    await reserveSeats(env, slug, d1, 4, 10);
    expect(await bookedSeats(env, slug, d2)).toBe(0);
  });
});
