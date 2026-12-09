/**
 * Xendit Invoice API integration via REST (no Node SDK — works on Workers).
 * Docs: https://developers.xendit.co/api-reference/#create-invoice
 */

const XENDIT_API = "https://api.xendit.co";

export type CreateInvoiceParams = {
  externalId: string;
  amount: number; // whole IDR
  description: string;
  payerEmail: string;
  customerName: string;
  successUrl: string;
  failureUrl: string;
  durationSeconds: number;
};

export type XenditInvoice = {
  id: string;
  external_id: string;
  status: string;
  invoice_url: string;
  amount: number;
};

function authHeader(secretKey: string): string {
  // Basic auth: base64(secretKey + ":")
  return "Basic " + btoa(`${secretKey}:`);
}

export async function createInvoice(
  env: Env,
  params: CreateInvoiceParams,
): Promise<XenditInvoice> {
  if (!env.XENDIT_SECRET_KEY) {
    throw new Error("XENDIT_SECRET_KEY is not configured");
  }

  const body = {
    external_id: params.externalId,
    amount: params.amount,
    currency: "IDR",
    description: params.description,
    payer_email: params.payerEmail,
    customer: { given_names: params.customerName, email: params.payerEmail },
    success_redirect_url: params.successUrl,
    failure_redirect_url: params.failureUrl,
    invoice_duration: params.durationSeconds,
    // Offer the payment methods Indonesian + international buyers expect.
    payment_methods: [
      "CREDIT_CARD",
      "QRIS",
      "OVO",
      "DANA",
      "SHOPEEPAY",
      "LINKAJA",
      "BCA",
      "BNI",
      "BRI",
      "MANDIRI",
      "PERMATA",
    ],
  };

  const res = await fetch(`${XENDIT_API}/v2/invoices`, {
    method: "POST",
    headers: {
      Authorization: authHeader(env.XENDIT_SECRET_KEY),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Xendit invoice creation failed (${res.status}): ${text}`);
  }

  return (await res.json()) as XenditInvoice;
}

/** Verify the webhook token Xendit sends in the `x-callback-token` header. */
export function verifyWebhookToken(env: Env, request: Request): boolean {
  const token = request.headers.get("x-callback-token");
  return !!env.XENDIT_CALLBACK_TOKEN && token === env.XENDIT_CALLBACK_TOKEN;
}

export type XenditWebhookPayload = {
  id: string;
  external_id: string;
  status: "PENDING" | "PAID" | "SETTLED" | "EXPIRED" | string;
  paid_amount?: number;
  payment_method?: string;
  payment_channel?: string;
};
