import { describe, it, expect, vi } from "vitest";
import { createInvoice, verifyWebhookToken } from "~/lib/xendit.server";
import { testEnv } from "../helpers";

describe("verifyWebhookToken", () => {
  const env = testEnv({ XENDIT_CALLBACK_TOKEN: "secret-token" });

  it("accepts a matching x-callback-token header", () => {
    const req = new Request("https://x/api/xendit/webhook", {
      headers: { "x-callback-token": "secret-token" },
    });
    expect(verifyWebhookToken(env, req)).toBe(true);
  });

  it("rejects a missing or wrong token", () => {
    expect(
      verifyWebhookToken(env, new Request("https://x", { headers: {} })),
    ).toBe(false);
    expect(
      verifyWebhookToken(env, new Request("https://x", { headers: { "x-callback-token": "nope" } })),
    ).toBe(false);
  });

  it("rejects when no callback token is configured", () => {
    const noEnv = testEnv({ XENDIT_CALLBACK_TOKEN: "" });
    const req = new Request("https://x", { headers: { "x-callback-token": "" } });
    expect(verifyWebhookToken(noEnv, req)).toBe(false);
  });
});

describe("createInvoice", () => {
  it("blocks an outbound payment request unless explicitly mocked", async () => {
    await expect(createInvoice(testEnv({ XENDIT_SECRET_KEY: "xnd_test_abc" }), {
      externalId: "blocked",
      amount: 100000,
      description: "network guard regression",
      payerEmail: "test@example.com",
      customerName: "Test",
      successUrl: "https://example.com/success",
      failureUrl: "https://example.com/failure",
      durationSeconds: 1800,
    })).rejects.toThrow("Unexpected outbound fetch in test; mock it explicitly");
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("throws if the secret key is not configured", async () => {
    const env = testEnv({ XENDIT_SECRET_KEY: "" });
    await expect(
      createInvoice(env, {
        externalId: "b1",
        amount: 100000,
        description: "x",
        payerEmail: "a@b.com",
        customerName: "A",
        successUrl: "https://s",
        failureUrl: "https://f",
        durationSeconds: 1800,
      }),
    ).rejects.toThrow(/XENDIT_SECRET_KEY/);
  });

  it("POSTs a correct invoice payload and returns the invoice", async () => {
    const env = testEnv({ XENDIT_SECRET_KEY: "xnd_test_abc" });
    let captured: any = null;

    const fetch = vi.mocked(globalThis.fetch).mockImplementationOnce(async (input, init) => {
      expect(input).toBe("https://api.xendit.co/v2/invoices");
      expect(init?.method).toBe("POST");
      captured = JSON.parse(String(init?.body));
      return Response.json({
        id: "inv_123",
        external_id: "b1",
        status: "PENDING",
        invoice_url: "https://checkout.xendit.co/web/inv_123",
        amount: 6200000,
      });
    });

    const inv = await createInvoice(env, {
      externalId: "b1",
      amount: 6200000,
      description: "Romantic Candlelight Dinner",
      payerEmail: "love@example.com",
      customerName: "Lovers",
      successUrl: "https://site/booking/b1",
      failureUrl: "https://site/booking/b1",
      durationSeconds: 1800,
    });

    expect(inv.id).toBe("inv_123");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(inv.invoice_url).toContain("checkout.xendit.co");

    // Verify the payload we sent to Xendit
    expect(captured.external_id).toBe("b1");
    expect(captured.amount).toBe(6200000);
    expect(captured.currency).toBe("IDR");
    expect(captured.invoice_duration).toBe(1800);
    expect(captured.payment_methods).toContain("QRIS");
    expect(captured.payment_methods).toContain("CREDIT_CARD");
    expect(captured.payer_email).toBe("love@example.com");
  });

  it("throws on a non-2xx response from Xendit", async () => {
    const env = testEnv({ XENDIT_SECRET_KEY: "xnd_test_abc" });
    const fetch = vi.mocked(globalThis.fetch).mockImplementationOnce(async (input, init) => {
      expect(input).toBe("https://api.xendit.co/v2/invoices");
      expect(init?.method).toBe("POST");
      return Response.json({ error_code: "INVALID", message: "bad" }, { status: 400 });
    });

    await expect(
      createInvoice(env, {
        externalId: "b2",
        amount: 1,
        description: "x",
        payerEmail: "a@b.com",
        customerName: "A",
        successUrl: "https://s",
        failureUrl: "https://f",
        durationSeconds: 1800,
      }),
    ).rejects.toThrow(/Xendit invoice creation failed \(400\)/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
