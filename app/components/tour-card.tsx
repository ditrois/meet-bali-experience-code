import { Link } from "react-router";
import type { Tour } from "~/lib/catalog.server";
import { formatIdr, unitLabel } from "~/lib/money";
import { localePath, type Locale } from "~/lib/i18n";

export function TourCard({ tour, locale = "en" }: { tour: Tour; locale?: Locale }) {
  return (
    <Link
      to={localePath(locale, `/tour/${tour.slug}`)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-jungle-100">
        {tour.heroImage ? (
          <img
            src={tour.heroImage}
            alt={tour.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-jungle-300">
            <span className="font-display text-2xl">Bali</span>
          </div>
        )}
        {tour.durationHours && (
          <span className="absolute top-3 left-3 rounded-full bg-jungle-900/75 px-2.5 py-1 text-xs font-500 text-sand-50">
            {tour.durationHours}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg leading-snug text-jungle-800 group-hover:text-jungle-600">
          {tour.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-jungle-900/60">{tour.overview}</p>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <span className="text-lg font-600 text-jungle-800">{formatIdr(tour.priceIdr)}</span>
            <span className="ml-1 text-xs text-jungle-900/50">{unitLabel(tour.priceUnit)}</span>
          </div>
          <span className="text-sm font-500 text-gold-600 group-hover:text-gold-700">
            View &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
