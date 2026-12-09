import { Form } from "react-router";

type CategoryOpt = { slug: string; name: string };

// Accepts a raw tours row (or partial for "new").
type TourRow = {
  slug?: string;
  categorySlug?: string;
  title?: string;
  titleId?: string | null;
  overview?: string;
  overviewId?: string | null;
  highlights?: string;
  highlightsId?: string | null;
  includes?: string;
  includesId?: string | null;
  excludes?: string;
  excludesId?: string | null;
  priceIdr?: number;
  priceUnit?: string;
  durationHours?: string | null;
  maxPerDay?: number;
  leadTimeHours?: number;
  heroImage?: string | null;
  images?: string;
  active?: boolean;
  featured?: boolean;
};

function jsonToLines(s: string | null | undefined): string {
  if (!s) return "";
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.join("\n") : "";
  } catch {
    return "";
  }
}

const input =
  "mt-1 w-full rounded-lg border border-sand-200 px-3 py-2 text-sm outline-none focus:border-jungle-500";
const label = "block text-sm font-500 text-jungle-800";
const fileInput =
  "block max-w-full text-sm text-jungle-900/60 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-jungle-700 file:px-4 file:py-2 file:text-sm file:font-500 file:text-white hover:file:bg-jungle-800";

export function TourForm({
  tour,
  categories,
  errors,
  isNew,
}: {
  tour: TourRow;
  categories: CategoryOpt[];
  errors?: string[];
  isNew: boolean;
}) {
  const galleryPaths = (() => {
    try {
      const v = JSON.parse(tour.images ?? "[]");
      return Array.isArray(v) ? (v as string[]) : [];
    } catch {
      return [];
    }
  })();

  return (
    <Form method="post" encType="multipart/form-data" className="space-y-8">
      {errors && errors.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <ul className="list-disc pl-5">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Core */}
      <section className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className={label}>Title (English)</span>
          <input name="title" defaultValue={tour.title ?? ""} required className={input} />
        </label>
        <label>
          <span className={label}>Category</span>
          <select name="categorySlug" defaultValue={tour.categorySlug ?? ""} required className={input}>
            <option value="" disabled>
              Select…
            </option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={label}>Price unit</span>
          <select name="priceUnit" defaultValue={tour.priceUnit ?? "person"} className={input}>
            <option value="person">per person</option>
            <option value="pax">per pax</option>
            <option value="couple">per couple</option>
          </select>
        </label>
        <label>
          <span className={label}>Price (IDR)</span>
          <input name="priceIdr" type="number" min="0" defaultValue={tour.priceIdr ?? ""} required className={input} />
        </label>
        <label>
          <span className={label}>Duration (e.g. "8–9 Hours")</span>
          <input name="durationHours" defaultValue={tour.durationHours ?? ""} className={input} />
        </label>
        <label>
          <span className={label}>Max guests per day</span>
          <input name="maxPerDay" type="number" min="1" defaultValue={tour.maxPerDay ?? 10} className={input} />
        </label>
        <label>
          <span className={label}>Lead time (hours)</span>
          <input name="leadTimeHours" type="number" min="0" defaultValue={tour.leadTimeHours ?? 24} className={input} />
        </label>
        <div className="sm:col-span-2">
          <span className={label}>Hero image</span>
          <div className="mt-1 flex items-center gap-4">
            {tour.heroImage ? (
              <img src={tour.heroImage} alt="" className="h-20 w-28 rounded-lg object-cover" />
            ) : (
              <div className="flex h-20 w-28 items-center justify-center rounded-lg bg-sand-100 text-xs text-jungle-900/40">
                none
              </div>
            )}
            <input type="file" name="heroImageFile" accept="image/*" className={fileInput} />
          </div>
          <input type="hidden" name="heroImage" value={tour.heroImage ?? ""} />
          <p className="mt-1 text-xs text-jungle-900/45">Upload to replace. Stored in Cloudflare R2.</p>
        </div>

        <div className="sm:col-span-2">
          <span className={label}>Gallery images</span>
          {galleryPaths.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {galleryPaths.map((src, i) => (
                <img key={i} src={src} alt="" className="h-16 w-20 rounded-md object-cover" />
              ))}
            </div>
          )}
          <input type="file" name="galleryFiles" accept="image/*" multiple className={`${fileInput} mt-2`} />
          <p className="mt-1 text-xs text-jungle-900/45">Uploaded files are added to the gallery.</p>
          <details className="mt-2">
            <summary className="cursor-pointer text-xs text-jungle-900/50">Edit gallery URLs manually</summary>
            <textarea name="images" rows={3} defaultValue={jsonToLines(tour.images)} className={`${input} mt-1`} />
          </details>
        </div>
        <div className="flex gap-6 sm:col-span-2">
          <label className="flex items-center gap-2 text-sm text-jungle-800">
            <input type="checkbox" name="active" defaultChecked={tour.active ?? true} /> Active
          </label>
          <label className="flex items-center gap-2 text-sm text-jungle-800">
            <input type="checkbox" name="featured" defaultChecked={tour.featured ?? false} /> Featured
          </label>
        </div>
      </section>

      {/* Bilingual content: English | Indonesian side by side */}
      <div className="grid gap-8 lg:grid-cols-2">
        <LangColumn
          flag="🇬🇧 English"
          suffix=""
          values={{
            overview: tour.overview ?? "",
            highlights: jsonToLines(tour.highlights),
            includes: jsonToLines(tour.includes),
            excludes: jsonToLines(tour.excludes),
          }}
        />
        <LangColumn
          flag="🇮🇩 Bahasa Indonesia"
          suffix="Id"
          note="Leave blank to fall back to English."
          titleField={{ name: "titleId", value: tour.titleId ?? "" }}
          values={{
            overview: tour.overviewId ?? "",
            highlights: jsonToLines(tour.highlightsId),
            includes: jsonToLines(tour.includesId),
            excludes: jsonToLines(tour.excludesId),
          }}
        />
      </div>

      <div className="flex items-center gap-3">
        <button className="rounded-full bg-jungle-700 px-6 py-2.5 font-600 text-white hover:bg-jungle-800">
          {isNew ? "Create experience" : "Save changes"}
        </button>
        {!isNew && (
          <button
            name="intent"
            value="delete"
            formNoValidate
            onClick={(e) => {
              if (!confirm("Delete this experience? This cannot be undone.")) e.preventDefault();
            }}
            className="rounded-full border border-red-200 px-6 py-2.5 font-500 text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        )}
      </div>
    </Form>
  );
}

function LangColumn({
  flag,
  suffix,
  note,
  titleField,
  values,
}: {
  flag: string;
  suffix: string;
  note?: string;
  titleField?: { name: string; value: string };
  values: { overview: string; highlights: string; includes: string; excludes: string };
}) {
  return (
    <section className="rounded-2xl border border-sand-200 bg-white p-5">
      <h3 className="font-600 text-jungle-800">{flag}</h3>
      {note && <p className="mt-0.5 text-xs text-jungle-900/45">{note}</p>}
      <div className="mt-4 space-y-4">
        {titleField && (
          <label className="block">
            <span className={label}>Title</span>
            <input name={titleField.name} defaultValue={titleField.value} className={input} />
          </label>
        )}
        <label className="block">
          <span className={label}>Overview</span>
          <textarea name={`overview${suffix}`} rows={4} defaultValue={values.overview} className={input} />
        </label>
        <label className="block">
          <span className={label}>Highlights (one per line)</span>
          <textarea name={`highlights${suffix}`} rows={4} defaultValue={values.highlights} className={input} />
        </label>
        <label className="block">
          <span className={label}>Included (one per line)</span>
          <textarea name={`includes${suffix}`} rows={3} defaultValue={values.includes} className={input} />
        </label>
        <label className="block">
          <span className={label}>Not included (one per line)</span>
          <textarea name={`excludes${suffix}`} rows={3} defaultValue={values.excludes} className={input} />
        </label>
      </div>
    </section>
  );
}
