import { Form, Link } from "react-router";
import { eq, desc } from "drizzle-orm";
import type { Route } from "./+types/booking-status";
import { getDb, bookings, payments } from "~/db";
import { markBookingPaid } from "~/lib/payment.server";
import { formatIdr } from "~/lib/money";
import { getLocale, makeT, localePath } from "~/lib/i18n";

export function meta() {
  return [{ title: "Your booking — Meet Bali Experience" }];
}

export async function loader({ context, params, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = getDb(env);
  const booking = await db.query.bookings.findFirst({ where: eq(bookings.id, params.id) });
  if (!booking) throw new Response("Booking not found", { status: 404 });

  const payment = await db.query.payments.findFirst({
    where: eq(payments.bookingId, booking.id),
    orderBy: [desc(payments.createdAt)],
  });

  const url = new URL(request.url);
  const devMode =
    url.searchParams.get("dev") === "1" ||
    !env.XENDIT_SECRET_KEY ||
    env.XENDIT_SECRET_KEY.includes("PLACEHOLDER");

  return { booking, checkoutUrl: payment?.checkoutUrl ?? null, devMode, locale: getLocale(request) };
}

// Dev-only: simulate a successful Xendit callback so the flow is testable
// without live keys. In production, payment is confirmed by the webhook.
export async function action({ context, params }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  if (env.XENDIT_SECRET_KEY && !env.XENDIT_SECRET_KEY.includes("PLACEHOLDER")) {
    throw new Response("Not available", { status: 403 });
  }
  await markBookingPaid(env, params.id, { dev: true });
  return { simulated: true };
}

export default function BookingStatus({ loaderData }: Route.ComponentProps) {
  const { booking, checkoutUrl, devMode, locale } = loaderData;
  const t = makeT(locale);
  const paid = booking.status === "paid";
  const pending = booking.status === "pending";

  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <div className="rounded-2xl border border-sand-200 bg-white p-8 shadow-sm">
        {paid ? (
          <Banner tone="success" icon="✓" title={t("booking.confirmed")}
            sub={t("booking.confirmedSub")} />
        ) : pending ? (
          <Banner tone="pending" icon="⏳" title={t("booking.awaiting")}
            sub={t("booking.awaitingSub")} />
        ) : booking.status === "expired" ? (
          <Banner tone="error" icon="⌛" title={locale === "id" ? "Pemesanan kedaluwarsa" : "Booking expired"}
            sub={locale === "id" ? "Tahanan ini kedaluwarsa sebelum pembayaran selesai. Silakan pesan lagi." : "This hold expired before payment was completed. Please book again."} />
        ) : (
          <Banner tone="error" icon="✕" title={locale === "id" ? "Pembayaran belum selesai" : "Payment not completed"}
            sub={locale === "id" ? "Kami tidak dapat mengonfirmasi pembayaran untuk pemesanan ini." : "We couldn't confirm payment for this booking."} />
        )}

        <dl className="mt-8 divide-y divide-sand-200 text-sm">
          <Row label={t("booking.experience")} value={booking.tourTitle} />
          <Row label={t("booking.date")} value={booking.date} />
          <Row label={t("booking.guests")} value={String(booking.pax)} />
          <Row label={t("tour.total")} value={formatIdr(booking.totalAmount)} />
          <Row label={t("booking.ref")} value={booking.id.slice(0, 8).toUpperCase()} />
          <Row label={t("booking.leadGuest")} value={booking.customerName} />
        </dl>

        {pending && checkoutUrl && (
          <a href={checkoutUrl}
            className="mt-8 block w-full rounded-full bg-gold-400 py-3 text-center font-600 text-jungle-900 hover:bg-gold-300">
            {t("booking.continue")}
          </a>
        )}

        {pending && devMode && (
          <Form method="post" className="mt-4">
            <button type="submit"
              className="w-full rounded-full border border-jungle-300 py-3 font-500 text-jungle-700 hover:bg-jungle-50">
              Simulate successful payment (dev)
            </button>
            <p className="mt-2 text-center text-xs text-jungle-900/40">
              Live Xendit keys not set — this stands in for the payment webhook.
            </p>
          </Form>
        )}

        {(paid || booking.status === "expired") && (
          <Link to={localePath(locale, "/experiences")}
            className="mt-8 block w-full rounded-full bg-jungle-700 py-3 text-center font-600 text-white hover:bg-jungle-800">
            {paid ? t("booking.browseMore") : locale === "id" ? "Pesan lagi" : "Book again"}
          </Link>
        )}
      </div>
    </div>
  );
}

function Banner({
  tone, icon, title, sub,
}: { tone: "success" | "pending" | "error"; icon: string; title: string; sub: string }) {
  const tones = {
    success: "bg-jungle-100 text-jungle-700",
    pending: "bg-gold-100 text-gold-700",
    error: "bg-red-100 text-red-600",
  };
  return (
    <div className="text-center">
      <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl ${tones[tone]}`}>
        {icon}
      </div>
      <h1 className="mt-4 font-display text-2xl text-jungle-800">{title}</h1>
      <p className="mt-2 text-jungle-900/60">{sub}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-3">
      <dt className="text-jungle-900/50">{label}</dt>
      <dd className="font-500 text-jungle-800">{value}</dd>
    </div>
  );
}
