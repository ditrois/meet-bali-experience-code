import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeAll, beforeEach, afterEach, vi } from "vitest";

// Apply Drizzle migrations to the test D1 once before any tests run.
beforeAll(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
});

// Vitest 4 isolates storage per file, not per test. Restore the previous clean
// database semantics explicitly, and fail closed on unmocked payment requests.
beforeEach(async () => {
  for (const table of ["payments", "bookings", "tour_availability", "tour_day_inventory", "tours", "categories"]) {
    await env.DB.prepare(`DELETE FROM ${table}`).run();
  }
  vi.stubGlobal("fetch", vi.fn(() => {
    throw new Error("Unexpected outbound fetch in test; mock it explicitly");
  }));
});

afterEach(() => vi.unstubAllGlobals());
