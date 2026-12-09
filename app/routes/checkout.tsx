import { redirect } from "react-router";
import { eq } from "drizzle-orm";
import type { Route } from "./+types/checkout";
import { getDb, bookings, payments } from "~/db";
import { getTour } from "~/lib/catalog.server";
import { resolveCapacity, reserveSeats, releaseSeats, HOLD_MINUTES } from "~/lib/booking.server";
import { createInvoice } from "~/lib/xendit.server";
import { getLocale, localePath } from "~/lib/i18n";

// A direct GET to the checkout URL has no form data — send them back to the tour.
export async function loader({ params, request }: Route.LoaderArgs) {
  return redirect(localePath(getLocale(request), `/tour/${params.slug}`));
}

export async function action({ request, context, params }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const form = await request.formData();
  const locale = getLocale(request);

  const tour = await getTour(env, params.slug, locale);
  if (!tour) throw new Response("Experience not found", { status: 404 });

  const date = String(form.get("date") ?? "");
  const pax = Math.max(1, parseInt(String(form.get("pax") ?? "1"), 10) || 1);
  const customerName = String(form.get("customerName") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const hotelPickup = String(form.get("hotelPickup") ?? "").trim() || null;
  const notes = String(form.get("notes") ?? "").trim() || null;

  // Validation
  const errors: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push("Please choose a valid date.");
  if (!customerName) errors.push("Name is required.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push("A valid email is required.");
  if (!phone) errors.push("Phone is required.");

  const minDate = new Date(Date.now() + tour.leadTimeHours * 3600_000).toISOString().slice(0, 10);
  if (date && date < minDate) {
    errors.push(`We need at least ${tour.leadTimeHours}h notice. Earliest date is ${minDate}.`);
  }

  if (errors.length) {
    return { ok: false as const, errors };
  }

  const cap = await resolveCapacity(env, params.slug, date);
  if (!cap || cap.blackout) {
    return { ok: false as const, errors: ["That date is not available. Please choose another."] };
  }
  if (pax > cap.capacity) {
    return { ok: false as const, errors: [`Maximum ${cap.capacity} per day for this experience.`] };
  }

  // Atomically reserve the seats — prevents overselling under concurrency.
  const reserved = await reserveSeats(env, params.slug, date, pax, cap.capacity);
  if (!reserved) {
    return {
      ok: false as const,
      errors: ["Sorry, this date just sold out. Please pick another date."],
    };
  }

  const db = getDb(env);
  const now = Date.now();
  const bookingId = crypto.randomUUID();
  const unitAmount = cap.unitPrice;
  const totalAmount = unitAmount * pax;
  const expiresAt = now + HOLD_MINUTES * 60_000;

  try {
    await db.insert(bookings).values({
      id: bookingId,
      tourSlug: tour.slug,
      tourTitle: tour.title,
      date,
      pax,
      unitAmount,
      totalAmount,
      currency: "IDR",
      status: "pending",
      customerName,
      email,
      phone,
      hotelPickup,
      notes,
      createdAt: now,
      expiresAt,
    });

    const siteUrl = env.SITE_URL || new URL(request.url).origin;
    const isPlaceholder =
      !env.XENDIT_SECRET_KEY || env.XENDIT_SECRET_KEY.includes("PLACEHOLDER");

    if (isPlaceholder) {
      // Dev mode without real Xendit keys: record a stub payment and show the
      // booking status page so the full flow stays testable.
      await db.insert(payments).values({
        id: crypto.randomUUID(),
        bookingId,
        provider: "xendit",
        externalId: bookingId,
        amount: totalAmount,
        currency: "IDR",
        status: "pending",
        checkoutUrl: null,
        rawPayload: JSON.stringify({ dev: true }),
        createdAt: now,
        updatedAt: now,
      });
      return redirect(localePath(locale, `/booking/${bookingId}`) + "?dev=1");
    }

    const invoice = await createInvoice(env, {
      externalId: bookingId,
      amount: totalAmount,
      description: `${tour.title} · ${date} · ${pax} ${tour.priceUnit}`,
      payerEmail: email,
      customerName,
      successUrl: `${siteUrl}${localePath(locale, `/booking/${bookingId}`)}`,
      failureUrl: `${siteUrl}${localePath(locale, `/booking/${bookingId}`)}`,
      durationSeconds: HOLD_MINUTES * 60,
    });

    await db.insert(payments).values({
      id: crypto.randomUUID(),
      bookingId,
      provider: "xendit",
      providerRef: invoice.id,
      externalId: bookingId,
      amount: totalAmount,
      currency: "IDR",
      status: invoice.status?.toLowerCase() ?? "pending",
      checkoutUrl: invoice.invoice_url,
      rawPayload: JSON.stringify(invoice),
      createdAt: now,
      updatedAt: now,
    });

    return redirect(invoice.invoice_url);
  } catch (err) {
    // Roll back the held seats so a payment failure doesn't leak inventory.
    await releaseSeats(env, params.slug, date, pax);
    await db.update(bookings).set({ status: "failed" }).where(eq(bookings.id, bookingId));
    console.error("checkout error", err);
    return {
      ok: false as const,
      errors: ["We couldn't start your payment. Please try again in a moment."],
    };
  }
}

export default function Checkout({ actionData }: Route.ComponentProps) {
  const errors = actionData && "errors" in actionData ? actionData.errors : null;
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="font-display text-3xl text-jungle-800">Completing your booking…</h1>
      {errors ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-left text-sm text-red-700">
          <p className="font-600">We couldn't process that:</p>
          <ul className="mt-2 list-disc pl-5">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
          <a href="javascript:history.back()" className="mt-4 inline-block font-500 underline">
            Go back and try again
          </a>
        </div>
      ) : (
        <p className="mt-4 text-jungle-900/60">Redirecting you to secure payment…</p>
      )}
    </div>
  );
}
