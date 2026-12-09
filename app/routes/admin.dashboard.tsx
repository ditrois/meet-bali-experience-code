import { Link } from "react-router";
import type { Route } from "./+types/admin.dashboard";
import { getStats } from "~/lib/admin.server";
import { PageHeader, StatusBadge } from "~/components/admin-chrome";
import { formatIdr } from "~/lib/money";

export function meta() {
  return [{ title: "Dashboard — Admin" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  return { stats: await getStats(context.cloudflare.env) };
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  const { stats } = loaderData;
  const cards = [
    { label: "Revenue (paid)", value: formatIdr(stats.revenue) },
    { label: "Paid bookings", value: String(stats.counts.paid ?? 0) },
    { label: "Pending", value: String(stats.counts.pending ?? 0) },
    { label: "Experiences", value: String(stats.tourCount) },
  ];
  return (
    <>
      <PageHeader title="Dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-sand-200 bg-white p-5">
            <div className="text-sm text-jungle-900/50">{c.label}</div>
            <div className="mt-1 font-display text-2xl text-jungle-800">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-sand-200 bg-white">
        <div className="flex items-center justify-between border-b border-sand-200 px-5 py-3">
          <h2 className="font-600 text-jungle-800">Recent bookings</h2>
          <Link to="/admin/bookings" className="text-sm text-gold-600 hover:text-gold-700">
            View all →
          </Link>
        </div>
        {stats.recent.length === 0 ? (
          <p className="p-5 text-sm text-jungle-900/50">No bookings yet.</p>
        ) : (
          <table className="w-full text-sm">
            <tbody className="divide-y divide-sand-100">
              {stats.recent.map((b) => (
                <tr key={b.id}>
                  <td className="px-5 py-3">
                    <div className="font-500 text-jungle-800">{b.tourTitle}</div>
                    <div className="text-xs text-jungle-900/50">
                      {b.customerName} · {b.date}
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right text-jungle-700">{formatIdr(b.totalAmount)}</td>
                  <td className="px-5 py-3 text-right">
                    <StatusBadge status={b.status} />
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
