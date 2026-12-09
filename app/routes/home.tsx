import { Link } from "react-router";
import type { Route } from "./+types/home";
import { getCategories, getFeaturedTours } from "~/lib/catalog.server";
import { TourCard } from "~/components/tour-card";
import { getLocale, makeT, localePath } from "~/lib/i18n";
import { buildMeta, jsonLd, organizationLd, websiteLd, canonicalOrigin } from "~/lib/seo";

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [{ title: "Meet Bali Experience" }];
  const { locale, origin } = data;
  const desc =
    locale === "id"
      ? "Temukan, rasakan, dan terhubung dengan Bali yang sesungguhnya. Tur dan pengalaman autentik oleh tim lokal — pesan online seketika."
      : "Discover, feel, and connect with the real Bali. Authentic tours and experiences crafted by a passionate local team — book online instantly.";
  const title =
    locale === "id"
      ? "Meet Bali Experience — Tur & Pengalaman Bali Autentik"
      : "Meet Bali Experience — Authentic Balinese Tours & Experiences";
  return [
    ...buildMeta({ title, description: desc, origin, path: "/", locale }),
    jsonLd(organizationLd(origin)),
    jsonLd(websiteLd(origin)),
  ];
}

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const locale = getLocale(request);
  const [categories, featured] = await Promise.all([
    getCategories(env, locale),
    getFeaturedTours(env, locale, 6),
  ]);
  return { categories, featured, locale, origin: canonicalOrigin(env, request) };
}

const WHY = {
  en: [
    { title: "Trusted", body: "Experienced local team with genuine hospitality — trusted by travelers worldwide." },
    { title: "Memorable", body: "Feel the real Bali through authentic stories, culture, and nature." },
    { title: "Sustainable & Respectful", body: "We care for Bali's environment and local communities with every step." },
    { title: "Ultimate Flexibility", body: "Your trip, your pace — we tailor every journey to your comfort and style." },
  ],
  id: [
    { title: "Terpercaya", body: "Tim lokal berpengalaman dengan keramahan tulus — dipercaya wisatawan dari seluruh dunia." },
    { title: "Berkesan", body: "Rasakan Bali yang sesungguhnya melalui kisah, budaya, dan alam yang autentik." },
    { title: "Berkelanjutan & Menghormati", body: "Kami menjaga lingkungan dan masyarakat lokal Bali di setiap langkah." },
    { title: "Fleksibilitas Penuh", body: "Perjalanan Anda, kecepatan Anda — kami sesuaikan setiap momen dengan gaya Anda." },
  ],
};

export default function Home({ loaderData }: Route.ComponentProps) {
  const { categories, featured, locale } = loaderData;
  const t = makeT(locale);
  const why = WHY[locale];
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src="/images/hero.jpg"
          alt="Bali landscape"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-jungle-900/55 via-jungle-900/40 to-jungle-900/70" />
        <div className="mx-auto max-w-6xl px-5 py-28 sm:py-36 text-center text-white">
          <p className="text-sm font-500 tracking-[0.3em] text-gold-300 uppercase">
            {t("home.tagline")}
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl font-display text-4xl leading-tight sm:text-6xl">
            {t("home.heroTitle")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-sand-100/90 sm:text-lg">
            {t("home.heroSub")}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to={localePath(locale, "/experiences")}
              className="rounded-full bg-gold-400 px-7 py-3 font-500 text-jungle-900 transition hover:bg-gold-300"
            >
              {t("home.exploreCta")}
            </Link>
            <a
              href="#categories"
              className="rounded-full border border-white/40 px-7 py-3 font-500 text-white transition hover:bg-white/10"
            >
              {t("home.browseCta")}
            </a>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-6xl px-5 py-16">
        <div className="text-center">
          <h2 className="font-display text-3xl text-jungle-800">{t("home.chooseTitle")}</h2>
          <p className="mx-auto mt-2 max-w-xl text-jungle-900/60">{t("home.chooseSub")}</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.slug}
              to={localePath(locale, `/experiences/${c.slug}`)}
              className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl bg-jungle-800 p-5 text-white"
            >
              {c.heroImage && (
                <img
                  src={c.heroImage}
                  alt={c.name}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-80"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-jungle-900/85 to-transparent" />
              <div className="relative">
                <h3 className="font-display text-xl">{c.name}</h3>
                {c.tagline && <p className="mt-1 text-sm text-sand-100/80">{c.tagline}</p>}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="bg-sand-100/60 py-16">
          <div className="mx-auto max-w-6xl px-5">
            <div className="flex items-end justify-between">
              <h2 className="font-display text-3xl text-jungle-800">{t("home.signature")}</h2>
              <Link to={localePath(locale, "/experiences")} className="text-sm font-500 text-gold-600 hover:text-gold-700">
                {t("home.viewAll")} &rarr;
              </Link>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((ft) => (
                <TourCard key={ft.slug} tour={ft} locale={locale} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Why choose */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center font-display text-3xl text-jungle-800">
          {t("home.whyTitle")}
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {why.map((w) => (
            <div key={w.title} className="rounded-2xl border border-sand-200 bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-jungle-100 text-jungle-700">
                ✦
              </div>
              <h3 className="mt-4 font-display text-lg text-jungle-800">{w.title}</h3>
              <p className="mt-2 text-sm text-jungle-900/60">{w.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Philosophy */}
      <section className="bg-jungle-800 py-16 text-sand-100">
        <div className="mx-auto max-w-3xl px-5 text-center">
          <p className="text-sm tracking-[0.3em] text-gold-300 uppercase">Tri Hita Karana</p>
          <p className="mt-4 font-display text-2xl leading-relaxed sm:text-3xl">
            Every experience is designed to bring you closer to Bali's true spirit — the harmony
            between humans and nature, each other, and the divine.
          </p>
        </div>
      </section>
    </>
  );
}
