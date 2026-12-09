import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/tour";
import { getTour, getCategory, getToursByCategory } from "~/lib/catalog.server";
import { formatIdr, approxUsd, unitLabel, paxLabel } from "~/lib/money";
import { TourCard } from "~/components/tour-card";
import { Gallery } from "~/components/gallery";
import { getLocale, makeT, localePath } from "~/lib/i18n";
import { buildMeta, jsonLd, tourLd, breadcrumbLd, canonicalOrigin } from "~/lib/seo";

export function meta({ data }: Route.MetaArgs) {
  if (!data?.tour) return [{ title: "Experience — Meet Bali Experience" }];
  const { tour, category, origin, locale } = data;
  const description = tour.overview.slice(0, 300);
  const crumbs = [
    { name: "Experiences", path: localePath(locale, "/experiences") },
    ...(category ? [{ name: category.name, path: localePath(locale, `/experiences/${category.slug}`) }] : []),
    { name: tour.title, path: localePath(locale, `/tour/${tour.slug}`) },
  ];
  return [
    ...buildMeta({
      title: tour.title,
      description,
      origin,
      path: `/tour/${tour.slug}`,
      image: tour.heroImage,
      locale,
      type: "product",
    }),
    jsonLd(tourLd(origin, tour)),
    jsonLd(breadcrumbLd(origin, crumbs)),
  ];
}

export async function loader({ context, params, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const locale = getLocale(request);
  const tour = await getTour(env, params.slug, locale);
  if (!tour) throw new Response("Experience not found", { status: 404 });

  const [category, siblings] = await Promise.all([
    getCategory(env, tour.categorySlug, locale),
    getToursByCategory(env, tour.categorySlug, locale),
  ]);
  const related = siblings.filter((s) => s.slug !== tour.slug).slice(0, 3);

  // Minimum bookable date = today + leadTime (in the visitor's perspective; server UTC is fine for a date picker floor).
  const min = new Date(Date.now() + tour.leadTimeHours * 3600_000);
  const minDate = min.toISOString().slice(0, 10);

  return { tour, category, related, minDate, locale, origin: canonicalOrigin(env, request) };
}

export default function TourPage({ loaderData }: Route.ComponentProps) {
  const { tour, category, related, minDate, locale } = loaderData;
  const t = makeT(locale);
  const [pax, setPax] = useState(tour.priceUnit === "couple" ? 1 : 2);
  const [date, setDate] = useState(minDate);
  const total = tour.priceIdr * pax;
  const gallery = tour.heroImage ? [tour.heroImage, ...tour.images] : tour.images;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <nav className="text-sm text-jungle-900/50">
        <Link to={localePath(locale, "/experiences")} className="hover:text-jungle-700">
          {t("nav.experiences")}
        </Link>
        {category && (
          <>
            {" / "}
            <Link to={localePath(locale, `/experiences/${category.slug}`)} className="hover:text-jungle-700">
              {category.name}
            </Link>
          </>
        )}
      </nav>

      <h1 className="mt-3 font-display text-3xl text-jungle-800 sm:text-4xl">{tour.title}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-jungle-900/60">
        {tour.durationHours && <span>⏱ {tour.durationHours}</span>}
        <span>★ {t("tour.localGuide")}</span>
        <span>✓ {t("tour.instantConfirm")}</span>
      </div>

      {/* Gallery — full (never-cropped) images, swipeable on mobile */}
      <Gallery images={gallery} title={tour.title} />

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        {/* Details */}
        <div>
          <section>
            <h2 className="font-display text-2xl text-jungle-800">{t("tour.overview")}</h2>
            <p className="mt-3 leading-relaxed text-jungle-900/75">{tour.overview}</p>
          </section>

          {tour.highlights.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-2xl text-jungle-800">{t("tour.highlights")}</h2>
              <ul className="mt-3 space-y-2.5">
                {tour.highlights.map((h, i) => (
                  <li key={i} className="flex gap-3 text-jungle-900/75">
                    <span className="mt-1 text-gold-500">✦</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {tour.includes.length > 0 && (
              <section>
                <h3 className="font-600 text-jungle-800">{t("tour.included")}</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-jungle-900/70">
                  {tour.includes.map((x, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-jungle-500">✓</span> {x}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {tour.excludes.length > 0 && (
              <section>
                <h3 className="font-600 text-jungle-800">{t("tour.notIncluded")}</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-jungle-900/70">
                  {tour.excludes.map((x, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-jungle-900/30">✕</span> {x}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>

        {/* Booking widget */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <form
            method="post"
            action={localePath(locale, `/tour/${tour.slug}/checkout`)}
            className="rounded-2xl border border-sand-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-700 text-jungle-800">{formatIdr(tour.priceIdr)}</span>
              <span className="text-sm text-jungle-900/50">{unitLabel(tour.priceUnit)}</span>
            </div>
            <p className="text-xs text-jungle-900/40">{approxUsd(tour.priceIdr)} per unit</p>

            <label className="mt-5 block text-sm font-500 text-jungle-800">
              {t("tour.selectDate")}
              <input
                type="date"
                name="date"
                required
                min={minDate}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-2.5 text-jungle-900 outline-none focus:border-jungle-500"
              />
            </label>

            <label className="mt-4 block text-sm font-500 text-jungle-800">
              {paxLabel(tour.priceUnit, locale)}
              <div className="mt-1 flex items-center justify-between rounded-lg border border-sand-200 bg-sand-50 px-3 py-2">
                <button
                  type="button"
                  onClick={() => setPax((p) => Math.max(1, p - 1))}
                  className="h-8 w-8 rounded-full bg-jungle-100 text-lg text-jungle-700 hover:bg-jungle-200"
                  aria-label="Decrease"
                >
                  –
                </button>
                <span className="text-lg font-600 text-jungle-800">{pax}</span>
                <button
                  type="button"
                  onClick={() => setPax((p) => Math.min(tour.maxPerDay, p + 1))}
                  className="h-8 w-8 rounded-full bg-jungle-100 text-lg text-jungle-700 hover:bg-jungle-200"
                  aria-label="Increase"
                >
                  +
                </button>
              </div>
            </label>
            <input type="hidden" name="pax" value={pax} />

            <div className="mt-5 space-y-2 border-t border-sand-200 pt-4 text-sm">
              <div className="flex justify-between text-jungle-900/60">
                <span>{formatIdr(tour.priceIdr)} × {pax}</span>
                <span>{formatIdr(total)}</span>
              </div>
              <div className="flex justify-between text-base font-700 text-jungle-800">
                <span>{t("tour.total")}</span>
                <span>{formatIdr(total)}</span>
              </div>
            </div>

            <fieldset className="mt-5 space-y-3 border-t border-sand-200 pt-4">
              <legend className="text-sm font-600 text-jungle-800">{t("tour.yourDetails")}</legend>
              <input name="customerName" required placeholder={t("tour.fullName")}
                className="w-full rounded-lg border border-sand-200 px-3 py-2.5 outline-none focus:border-jungle-500" />
              <input name="email" type="email" required placeholder={t("tour.email")}
                className="w-full rounded-lg border border-sand-200 px-3 py-2.5 outline-none focus:border-jungle-500" />
              <input name="phone" required placeholder={t("tour.phone")}
                className="w-full rounded-lg border border-sand-200 px-3 py-2.5 outline-none focus:border-jungle-500" />
              <input name="hotelPickup" placeholder={t("tour.pickup")}
                className="w-full rounded-lg border border-sand-200 px-3 py-2.5 outline-none focus:border-jungle-500" />
              <textarea name="notes" rows={2} placeholder={t("tour.requests")}
                className="w-full rounded-lg border border-sand-200 px-3 py-2.5 outline-none focus:border-jungle-500" />
            </fieldset>

            <button
              type="submit"
              className="mt-5 w-full rounded-full bg-gold-400 py-3 font-600 text-jungle-900 transition hover:bg-gold-300"
            >
              {t("tour.bookPay")} {formatIdr(total)}
            </button>
            <p className="mt-3 text-center text-xs text-jungle-900/45">
              {t("tour.secure")}
            </p>
          </form>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl text-jungle-800">{t("tour.alsoLike")}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((rt) => (
              <TourCard key={rt.slug} tour={rt} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
