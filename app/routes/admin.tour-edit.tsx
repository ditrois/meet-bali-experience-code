import { redirect } from "react-router";
import { eq } from "drizzle-orm";
import type { Route } from "./+types/admin.tour-edit";
import { getDb, tours, categories } from "~/db";
import { parseTourForm } from "~/lib/admin.server";
import { applyImageUploads } from "~/lib/upload.server";
import { PageHeader } from "~/components/admin-chrome";
import { TourForm } from "~/components/admin-tour-form";

export function meta({ data }: Route.MetaArgs) {
  return [{ title: `Edit ${data?.tour?.title ?? "experience"} — Admin` }];
}

export async function loader({ context, params }: Route.LoaderArgs) {
  const db = getDb(context.cloudflare.env);
  const tour = await db.query.tours.findFirst({ where: eq(tours.slug, params.slug) });
  if (!tour) throw new Response("Not found", { status: 404 });
  const cats = await db.select().from(categories);
  return { tour, categories: cats };
}

export async function action({ context, request, params }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const db = getDb(env);
  const form = await request.formData();

  if (form.get("intent") === "delete") {
    await db.delete(tours).where(eq(tours.slug, params.slug));
    return redirect("/admin/tours");
  }

  const current = await db.query.tours.findFirst({ where: eq(tours.slug, params.slug) });
  if (!current) throw new Response("Not found", { status: 404 });

  await applyImageUploads(env, form);
  const parsed = parseTourForm(form, params.slug, current.createdAt);
  if (!parsed.ok) return { errors: parsed.errors };

  await db.update(tours).set(parsed.values).where(eq(tours.slug, params.slug));
  return { ok: true, saved: true };
}

export default function EditTour({ loaderData, actionData }: Route.ComponentProps) {
  const { tour, categories } = loaderData;
  return (
    <>
      <PageHeader title={`Edit: ${tour.title}`} />
      {actionData && "saved" in actionData && actionData.saved && (
        <div className="mb-4 rounded-xl border border-jungle-200 bg-jungle-50 p-3 text-sm text-jungle-700">
          Changes saved.
        </div>
      )}
      <TourForm
        tour={tour}
        categories={categories}
        isNew={false}
        errors={actionData && "errors" in actionData ? actionData.errors : undefined}
      />
    </>
  );
}
