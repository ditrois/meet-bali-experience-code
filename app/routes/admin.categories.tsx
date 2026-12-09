import { Form } from "react-router";
import { eq, sql } from "drizzle-orm";
import type { Route } from "./+types/admin.categories";
import { getDb, categories, tours } from "~/db";
import { slugify } from "~/lib/admin.server";
import { applyImageUploads } from "~/lib/upload.server";
import { PageHeader } from "~/components/admin-chrome";

export function meta() {
  return [{ title: "Categories — Admin" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const db = getDb(context.cloudflare.env);
  const rows = await db.select().from(categories).orderBy(categories.sortOrder);
  const counts = await db
    .select({ slug: tours.categorySlug, n: sql<number>`count(*)` })
    .from(tours)
    .groupBy(tours.categorySlug);
  const countMap: Record<string, number> = {};
  for (const c of counts) countMap[c.slug] = Number(c.n);
  return { categories: rows, countMap };
}

export async function action({ context, request }: Route.ActionArgs) {
  const db = getDb(context.cloudflare.env);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "save");

  if (intent === "create") {
    const name = String(form.get("name") ?? "").trim();
    let slug = slugify(String(form.get("slug") ?? "") || name);
    if (!name || !slug) return { ok: false, error: "Name (and a valid slug) is required." };
    const existing = await db.query.categories.findFirst({ where: eq(categories.slug, slug) });
    if (existing) return { ok: false, error: `Slug "${slug}" already exists.` };
    await applyImageUploads(context.cloudflare.env, form);
    const max = await db.select({ m: sql<number>`coalesce(max(${categories.sortOrder}),0)` }).from(categories);
    await db.insert(categories).values({
      slug,
      name,
      tagline: String(form.get("tagline") ?? "").trim() || null,
      description: String(form.get("description") ?? "").trim() || null,
      nameId: String(form.get("nameId") ?? "").trim() || null,
      taglineId: String(form.get("taglineId") ?? "").trim() || null,
      descriptionId: String(form.get("descriptionId") ?? "").trim() || null,
      heroImage: String(form.get("heroImage") ?? "").trim() || null,
      sortOrder: Number(max[0]?.m ?? 0) + 1,
    });
    return { ok: true, saved: slug, created: true };
  }

  const slug = String(form.get("slug") ?? "");
  if (!slug) return { ok: false };

  if (intent === "delete") {
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)` })
      .from(tours)
      .where(eq(tours.categorySlug, slug));
    if (Number(n) > 0) {
      return { ok: false, error: `Cannot delete — ${n} experience(s) still use this category.` };
    }
    await db.delete(categories).where(eq(categories.slug, slug));
    return { ok: true, deleted: slug };
  }

  // save (update)
  await applyImageUploads(context.cloudflare.env, form);
  await db
    .update(categories)
    .set({
      name: String(form.get("name") ?? "").trim(),
      tagline: String(form.get("tagline") ?? "").trim() || null,
      description: String(form.get("description") ?? "").trim() || null,
      nameId: String(form.get("nameId") ?? "").trim() || null,
      taglineId: String(form.get("taglineId") ?? "").trim() || null,
      descriptionId: String(form.get("descriptionId") ?? "").trim() || null,
      heroImage: String(form.get("heroImage") ?? "").trim() || null,
      sortOrder: parseInt(String(form.get("sortOrder") ?? "0"), 10) || 0,
    })
    .where(eq(categories.slug, slug));
  return { ok: true, saved: slug };
}

const input = "mt-1 w-full rounded-lg border border-sand-200 px-3 py-2 text-sm outline-none focus:border-jungle-500";
const label = "block text-sm font-500 text-jungle-800";
const fileInput =
  "block max-w-full text-sm text-jungle-900/60 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-jungle-700 file:px-4 file:py-2 file:text-sm file:font-500 file:text-white hover:file:bg-jungle-800";

export default function AdminCategories({ loaderData, actionData }: Route.ComponentProps) {
  const { categories: rows, countMap } = loaderData;
  return (
    <>
      <PageHeader title="Categories" />

      {actionData && actionData.ok === false && actionData.error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.error}
        </div>
      )}

      {/* Create */}
      <details className="mb-4 rounded-2xl border border-jungle-200 bg-jungle-50/50" open={(actionData as any)?.created}>
        <summary className="cursor-pointer px-5 py-3 font-500 text-jungle-800">+ New category</summary>
        <Form method="post" encType="multipart/form-data" className="grid gap-4 border-t border-jungle-100 p-5 sm:grid-cols-2">
          <input type="hidden" name="intent" value="create" />
          <label><span className={label}>Name (EN)</span><input name="name" required className={input} /></label>
          <label><span className={label}>Slug (optional)</span><input name="slug" placeholder="auto from name" className={input} /></label>
          <label><span className={label}>Nama (ID)</span><input name="nameId" className={input} /></label>
          <label><span className={label}>Tagline (EN)</span><input name="tagline" className={input} /></label>
          <label><span className={label}>Tagline (ID)</span><input name="taglineId" className={input} /></label>
          <label className="sm:col-span-2"><span className={label}>Description (EN)</span><textarea name="description" rows={2} className={input} /></label>
          <label className="sm:col-span-2"><span className={label}>Deskripsi (ID)</span><textarea name="descriptionId" rows={2} className={input} /></label>
          <label className="sm:col-span-2"><span className={label}>Hero image</span><input type="file" name="heroImageFile" accept="image/*" className={`${fileInput} mt-1`} /><input type="hidden" name="heroImage" value="" /></label>
          <div className="sm:col-span-2">
            <button className="rounded-full bg-jungle-700 px-5 py-2 text-sm font-600 text-white hover:bg-jungle-800">Create category</button>
          </div>
        </Form>
      </details>

      <div className="space-y-3">
        {rows.map((c) => (
          <details key={c.slug} className="rounded-2xl border border-sand-200 bg-white" open={actionData?.saved === c.slug}>
            <summary className="cursor-pointer px-5 py-3 font-500 text-jungle-800">
              {c.name} <span className="text-xs text-jungle-900/40">/{c.slug}</span>
              <span className="ml-2 text-xs text-jungle-900/40">· {countMap[c.slug] ?? 0} experiences</span>
              {actionData?.saved === c.slug && <span className="ml-2 text-xs text-jungle-600">✓ saved</span>}
            </summary>
            <Form method="post" encType="multipart/form-data" className="grid gap-4 border-t border-sand-100 p-5 sm:grid-cols-2">
              <input type="hidden" name="slug" value={c.slug} />
              <label><span className={label}>Name (EN)</span><input name="name" defaultValue={c.name} className={input} /></label>
              <label><span className={label}>Nama (ID)</span><input name="nameId" defaultValue={c.nameId ?? ""} className={input} /></label>
              <label><span className={label}>Tagline (EN)</span><input name="tagline" defaultValue={c.tagline ?? ""} className={input} /></label>
              <label><span className={label}>Tagline (ID)</span><input name="taglineId" defaultValue={c.taglineId ?? ""} className={input} /></label>
              <label className="sm:col-span-1"><span className={label}>Description (EN)</span><textarea name="description" rows={3} defaultValue={c.description ?? ""} className={input} /></label>
              <label className="sm:col-span-1"><span className={label}>Deskripsi (ID)</span><textarea name="descriptionId" rows={3} defaultValue={c.descriptionId ?? ""} className={input} /></label>
              <div className="sm:col-span-2">
                <span className={label}>Hero image</span>
                <div className="mt-1 flex items-center gap-4">
                  {c.heroImage ? (
                    <img src={c.heroImage} alt="" className="h-16 w-24 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-16 w-24 items-center justify-center rounded-lg bg-sand-100 text-xs text-jungle-900/40">none</div>
                  )}
                  <input type="file" name="heroImageFile" accept="image/*" className={fileInput} />
                </div>
                <input type="hidden" name="heroImage" value={c.heroImage ?? ""} />
              </div>
              <label><span className={label}>Sort order</span><input name="sortOrder" type="number" defaultValue={c.sortOrder} className={input} /></label>
              <div className="flex items-end gap-3 sm:col-span-2">
                <button name="intent" value="save" className="rounded-full bg-jungle-700 px-5 py-2 text-sm font-600 text-white hover:bg-jungle-800">Save</button>
                <button
                  name="intent"
                  value="delete"
                  formNoValidate
                  onClick={(e) => {
                    if (!confirm(`Delete category "${c.name}"?`)) e.preventDefault();
                  }}
                  className="rounded-full border border-red-200 px-5 py-2 text-sm font-500 text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </Form>
          </details>
        ))}
      </div>
    </>
  );
}
