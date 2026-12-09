import { Form, useSearchParams } from "react-router";
import type { Route } from "./+types/admin.bookings";
import { listBookings } from "~/lib/admin.server";
import { markBookingPaid, markBookingFailed } from "~/lib/payment.server";
import { PageHeader, StatusBadge } from "~/components/admin-chrome";
import { formatIdr } from "~/lib/money";

export function meta() {
  return [{ title: "Bookings — Admin" }];
}

const FILTERS = ["all", "pending", "paid", "expired", "cancelled", "failed"];

export async function loader({ context, request }: Route.LoaderArgs) {
  const status = new URL(request.url).searchParams.get("status") ?? "all";
  const rows = await listBookings(context.cloudflare.env, status);
  return { rows, status };
}

export async function action({ context, request }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const intent = String(form.get("intent") ?? "");

  if (intent === "mark-paid") {
    await markBookingPaid(env, id);
  } else if (intent === "cancel") {
    await markBookingFailed(env, id, "cancelled");
  }
  return { ok: true };
}

export default function AdminBookings({ loaderData }: Route.ComponentProps) {
  const { rows, status } = loaderData;
  const [, setParams] = useSearchParams();

  return (
    <>
      <PageHeader title="Bookings" />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setParams(f === "all" ? {} : { status: f })}
            className={`rounded-full px-3 py-1 text-sm capitalize transition ${
              status === f ? "bg-jungle-700 text-white" : "bg-white text-jungle-700 border border-sand-200"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white">
        {rows.length === 0 ? (
          <p className="p-5 text-sm text-jungle-900/50">No bookings.</p>
        ) : (
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-sand-100 text-left text-xs text-jungle-900/50 uppercase">
              <tr>
                <th className="px-4 py-2.5">Experience / Guest</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5 text-right">Pax</th>
                <th className="px-4 py-2.5 text-right">Total</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3">
                    <div className="font-500 text-jungle-800">{b.tourTitle}</div>
                    <div className="text-xs text-jungle-900/50">
                      {b.customerName} · {b.email} · {b.phone}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-jungle-700">{b.date}</td>
                  <td className="px-4 py-3 text-right">{b.pax}</td>
                  <td className="px-4 py-3 text-right">{formatIdr(b.totalAmount)}</td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {b.status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <Form method="post">
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="intent" value="mark-paid" />
                          <button className="rounded-md bg-jungle-700 px-2.5 py-1 text-xs text-white hover:bg-jungle-800">
                            Mark paid
                          </button>
                        </Form>
                        <Form method="post">
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="intent" value="cancel" />
                          <button className="rounded-md border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50">
                            Cancel
                          </button>
                        </Form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
