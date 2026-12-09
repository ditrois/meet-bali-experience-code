import { Link } from "react-router";
import type { Route } from "./+types/category";
import { getCategory, getToursByCategory } from "~/lib/catalog.server";
import { TourCard } from "~/components/tour-card";
import { getLocale, localePath } from "~/lib/i18n";
import { buildMeta, jsonLd, breadcrumbLd, canonicalOrigin } from "~/lib/seo";

export function meta({ data }: Route.MetaArgs) {
  if (!data?.category) return [{ title: "Experiences — Meet Bali Experience" }];
  const { category, origin, locale } = data;
  const description =
    category.description ??
    `Explore ${category.name} experiences in Bali with Meet Bali Experience.`;
  return [
    ...buildMeta({
      title: category.name,
      description,
      origin,
      path: `/experiences/${category.slug}`,
      image: category.heroImage,
      locale,
    }),
    jsonLd(
      breadcrumbLd(origin, [
        { name: "Experiences", path: "/experiences" },
        { name: category.name, path: `/experiences/${category.slug}` },
      ]),
    ),
  ];
}

export async function loader({ context, params, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const locale = getLocale(request);
  const category = await getCategory(env, params.category, locale);
  if (!category) {
    throw new Response("Category not found", { status: 404 });
  }
  const tours = await getToursByCategory(env, params.category, locale);
  return { category, tours, locale, origin: canonicalOrigin(env, request) };
}

export default function Category({ loaderData }: Route.ComponentProps) {
  const { category, tours } = loaderData;
  return (
    <div>
      <section className="relative isolate overflow-hidden bg-jungle-800 text-white">
        {category.heroImage && (
          <img
            src={category.heroImage}
            alt={category.name}
            className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45"
          />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-jungle-900 to-jungle-900/40" />
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Link to={localePath(loaderData.locale, "/experiences")} className="text-sm text-gold-300 hover:text-gold-200">
            &larr; {loaderData.locale === "id" ? "Semua pengalaman" : "All experiences"}
          </Link>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl">{category.name}</h1>
          {category.tagline && (
            <p className="mt-2 text-lg text-sand-100/85">{category.tagline}</p>
          )}
          {category.description && (
            <p className="mt-4 max-w-2xl text-sand-100/75">{category.description}</p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        {tours.length === 0 ? (
          <p className="text-jungle-900/60">
            {loaderData.locale === "id"
              ? "Pengalaman lain dalam kategori ini segera hadir."
              : "More experiences in this category coming soon."}
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((t) => (
              <TourCard key={t.slug} tour={t} locale={loaderData.locale} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
