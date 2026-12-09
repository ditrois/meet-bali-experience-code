import { Link } from "react-router";
import type { Route } from "./+types/admin.tours";
import { listToursWithCategory } from "~/lib/admin.server";
import { PageHeader } from "~/components/admin-chrome";
import { formatIdr } from "~/lib/money";

export function meta() {
  return [{ title: "Experiences — Admin" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  return { tours: await listToursWithCategory(context.cloudflare.env) };
}

export default function AdminTours({ loaderData }: Route.ComponentProps) {
  const { tours } = loaderData;
  return (
    <>
      <PageHeader
        title="Experiences"
        action={
          <Link
            to="/admin/tours/new"
            className="rounded-full bg-jungle-700 px-4 py-2 text-sm font-500 text-white hover:bg-jungle-800"
          >
            + New experience
          </Link>
        }
      />
      <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-sand-100 text-left text-xs text-jungle-900/50 uppercase">
            <tr>
              <th className="px-4 py-2.5">Title</th>
              <th className="px-4 py-2.5">Category</th>
              <th className="px-4 py-2.5 text-right">Price</th>
              <th className="px-4 py-2.5 text-right">Cap/day</th>
              <th className="px-4 py-2.5">Flags</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {tours.map((t) => (
              <tr key={t.slug} className="hover:bg-sand-50">
                <td className="px-4 py-3">
                  <Link to={`/admin/tours/${t.slug}`} className="font-500 text-jungle-800 hover:text-gold-600">
                    {t.title}
                  </Link>
                  <div className="text-xs text-jungle-900/40">{t.slug}</div>
                </td>
                <td className="px-4 py-3 text-jungle-700">{t.categoryName ?? t.categorySlug}</td>
                <td className="px-4 py-3 text-right">
                  {formatIdr(t.priceIdr)}
                  <span className="text-xs text-jungle-900/40">/{t.priceUnit}</span>
                </td>
                <td className="px-4 py-3 text-right">{t.maxPerDay}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    {t.featured && <span className="rounded bg-gold-100 px-1.5 py-0.5 text-xs text-gold-700">Featured</span>}
                    <span
                      className={`rounded px-1.5 py-0.5 text-xs ${
                        t.active ? "bg-jungle-100 text-jungle-700" : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      {t.active ? "Active" : "Hidden"}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
