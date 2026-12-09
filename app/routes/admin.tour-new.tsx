import { redirect } from "react-router";
import { eq } from "drizzle-orm";
import type { Route } from "./+types/admin.tour-new";
import { getDb, tours, categories } from "~/db";
import { parseTourForm, slugify } from "~/lib/admin.server";
import { applyImageUploads } from "~/lib/upload.server";
import { PageHeader } from "~/components/admin-chrome";
import { TourForm } from "~/components/admin-tour-form";

export function meta() {
  return [{ title: "New experience — Admin" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const cats = await getDb(context.cloudflare.env).select().from(categories);
  return { categories: cats };
}

export async function action({ context, request }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const db = getDb(env);
  const form = await request.formData();

  const title = String(form.get("title") ?? "").trim();
  let slug = slugify(title);
  if (!slug) return { errors: ["Title is required."] };

  // Ensure slug uniqueness
  const existing = await db.query.tours.findFirst({ where: eq(tours.slug, slug) });
  if (existing) slug = `${slug}-${Math.floor(Date.now() % 10000)}`;

  await applyImageUploads(env, form);
  const parsed = parseTourForm(form, slug, Date.now());
  if (!parsed.ok) return { errors: parsed.errors };

  await db.insert(tours).values(parsed.values);
  return redirect(`/admin/tours/${slug}`);
}

export default function NewTour({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <>
      <PageHeader title="New experience" />
      <TourForm tour={{}} categories={loaderData.categories} isNew errors={actionData?.errors} />
    </>
  );
}
