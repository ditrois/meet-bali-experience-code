import type { Route } from "./+types/api.xendit.webhook";
import { verifyWebhookToken, type XenditWebhookPayload } from "~/lib/xendit.server";
import { markBookingPaid, markBookingFailed } from "~/lib/payment.server";

/**
 * Xendit invoice webhook. Configure the callback URL in the Xendit dashboard to
 * POST here, and set XENDIT_CALLBACK_TOKEN to the verification token shown there.
 * Payment is the source of truth — we only confirm a booking from this callback.
 */
export async function action({ request, context }: Route.ActionArgs) {
  const env = context.cloudflare.env;

  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  if (!verifyWebhookToken(env, request)) {
    return new Response("Invalid callback token", { status: 401 });
  }

  let payload: XenditWebhookPayload;
  try {
    payload = (await request.json()) as XenditWebhookPayload;
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const bookingId = payload.external_id;
  const status = (payload.status || "").toUpperCase();

  if (status === "PAID" || status === "SETTLED") {
    await markBookingPaid(env, bookingId, { payload });
  } else if (status === "EXPIRED") {
    await markBookingFailed(env, bookingId, "expired");
  }
  // Other statuses (PENDING, etc.) are acknowledged without state change.

  return Response.json({ received: true });
}

// Webhooks are POST-only; a GET is just a health check.
export async function loader() {
  return Response.json({ ok: true });
}
