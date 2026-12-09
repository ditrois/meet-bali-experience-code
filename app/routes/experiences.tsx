import { Link } from "react-router";
import type { Route } from "./+types/experiences";
import { getAllTours, getCategories } from "~/lib/catalog.server";
import { TourCard } from "~/components/tour-card";
import { getLocale, makeT, localePath } from "~/lib/i18n";
import { buildMeta, canonicalOrigin } from "~/lib/seo";

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [{ title: "All Experiences — Meet Bali Experience" }];
  const { locale, origin } = data;
  return buildMeta({
    title: locale === "id" ? "Semua Pengalaman" : "All Experiences",
    description:
      locale === "id"
        ? "Jelajahi semua tur dan pengalaman Bali — petualangan, budaya, kuliner, keluarga, bulan madu, spiritual, dan lainnya."
        : "Browse all Bali tours and experiences — adventure, culture, culinary, family, honeymoon, spiritual wellness, and more.",
    origin,
    path: "/experiences",
    locale,
  });
}

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const locale = getLocale(request);
  const [categories, allTours] = await Promise.all([
    getCategories(env, locale),
    getAllTours(env, locale),
  ]);
  // Group every experience under its category (in category sort order).
  // Categories with no live experiences are skipped.
  const groups = categories
    .map((category) => ({
      category,
      tours: allTours.filter((tour) => tour.categorySlug === category.slug),
    }))
    .filter((group) => group.tours.length > 0);
  return { groups, locale, origin: canonicalOrigin(env, request) };
}

export default function Experiences({ loaderData }: Route.ComponentProps) {
  const { groups, locale } = loaderData;
  const t = makeT(locale);
  return (
    <div className="mx-auto max-w-6xl px-5 py-14">
      <header className="max-w-2xl">
        <p className="text-sm font-500 tracking-[0.25em] text-gold-600 uppercase">
          {t("nav.experiences")}
        </p>
        <h1 className="mt-2 font-display text-4xl text-jungle-800">
          {locale === "id" ? "Semua pengalaman kami" : "Every Bali experience we offer"}
        </h1>
        <p className="mt-3 text-jungle-900/60">
          {locale === "id"
            ? "Telusuri setiap tur dan pengalaman kami — dikelompokkan berdasarkan kategori. Pilih satu untuk melihat detail lengkap dan memesan secara instan."
            : "Browse every individual tour and experience, grouped by category. Pick any one for full details and instant booking."}
        </p>
      </header>

      <div className="mt-12 space-y-16">
        {groups.map(({ category, tours }) => (
          <section key={category.slug}>
            <div className="flex items-end justify-between gap-4 border-b border-sand-200 pb-3">
              <div>
                <h2 className="font-display text-2xl text-jungle-800">{category.name}</h2>
                {category.tagline && (
                  <p className="mt-1 text-sm text-jungle-900/55">{category.tagline}</p>
                )}
              </div>
              <Link
                to={localePath(locale, `/experiences/${category.slug}`)}
                className="shrink-0 text-sm font-500 text-gold-600 hover:text-gold-700"
              >
                {t("common.viewAll")} &rarr;
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {tours.map((tour) => (
                <TourCard key={tour.slug} tour={tour} locale={locale} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
