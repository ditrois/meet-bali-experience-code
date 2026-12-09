import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { action, loader } from "~/routes/api.xendit.webhook";
import { getDb, bookings } from "~/db";
import { reserveSeats, bookedSeats } from "~/lib/booking.server";
import { testEnv, seedTour, seedBooking, seedPayment, makeContext, futureDate } from "../helpers";

const TOKEN = "wh-secret";
const ENV = () => testEnv({ XENDIT_CALLBACK_TOKEN: TOKEN });

function callWebhook(env: Env, body: unknown, opts: { token?: string; method?: string } = {}) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (opts.token !== undefined) headers["x-callback-token"] = opts.token;
  return action({
    request: new Request("https://site/api/xendit/webhook", {
      method: opts.method ?? "POST",
      headers,
      body: JSON.stringify(body),
    }),
    context: makeContext(env) as any,
    params: {},
  } as any);
}

describe("xendit webhook route", () => {
  it("health-checks via GET loader", async () => {
    const res: any = await loader();
    expect(await res.json()).toEqual({ ok: true });
  });

  it("rejects non-POST methods with 405", async () => {
    const res = await callWebhook(ENV(), {}, { token: TOKEN, method: "PUT" });
    expect((res as Response).status).toBe(405);
  });

  it("rejects a missing/invalid callback token with 401", async () => {
    const res = await callWebhook(ENV(), { external_id: "x", status: "PAID" }); // no token
    expect((res as Response).status).toBe(401);
    const wrong = await callWebhook(ENV(), { external_id: "x", status: "PAID" }, { token: "nope" });
    expect((wrong as Response).status).toBe(401);
  });

  it("confirms a booking on PAID", async () => {
    const env = ENV();
    const { id } = await seedBooking({ status: "pending" });
    await seedPayment(id);

    const res = await callWebhook(
      env,
      { id: "inv_1", external_id: id, status: "PAID", paid_amount: 1000000 },
      { token: TOKEN },
    );
    expect((res as Response).status).toBe(200);

    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("paid");
  });

  it("treats SETTLED the same as PAID", async () => {
    const env = ENV();
    const { id } = await seedBooking({ status: "pending" });
    await seedPayment(id);
    await callWebhook(env, { external_id: id, status: "SETTLED" }, { token: TOKEN });
    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("paid");
  });

  it("expires a booking and releases seats on EXPIRED", async () => {
    const env = ENV();
    const { slug } = await seedTour();
    const date = futureDate();
    await reserveSeats(env, slug, date, 2, 10);
    const { id } = await seedBooking({ tourSlug: slug, date, pax: 2, status: "pending" });
    await seedPayment(id);

    await callWebhook(env, { external_id: id, status: "EXPIRED" }, { token: TOKEN });

    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("expired");
    expect(await bookedSeats(env, slug, date)).toBe(0);
  });

  it("ignores intermediate statuses without changing state", async () => {
    const env = ENV();
    const { id } = await seedBooking({ status: "pending" });
    const res = await callWebhook(env, { external_id: id, status: "PENDING" }, { token: TOKEN });
    expect((res as Response).status).toBe(200);
    const b = await getDb(env).query.bookings.findFirst({ where: eq(bookings.id, id) });
    expect(b!.status).toBe("pending");
  });
});
