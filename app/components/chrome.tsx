import { Link, NavLink } from "react-router";
import { makeT, localePath, switchLocalePath, type Locale } from "~/lib/i18n";

const WHATSAPP = "https://wa.me/6281000000000";

function LanguageSwitcher({ locale, pathname }: { locale: Locale; pathname: string }) {
  const base = "px-2 py-0.5 text-xs font-600 rounded transition";
  return (
    <div className="flex items-center rounded-full border border-sand-200 bg-white p-0.5">
      <Link to={switchLocalePath(pathname, "", "en")} className={`${base} ${locale === "en" ? "bg-jungle-700 text-white" : "text-jungle-700"}`}>
        EN
      </Link>
      <Link to={switchLocalePath(pathname, "", "id")} className={`${base} ${locale === "id" ? "bg-jungle-700 text-white" : "text-jungle-700"}`}>
        ID
      </Link>
    </div>
  );
}

export function SiteHeader({ locale }: { locale: Locale; pathname?: string }) {
  const t = makeT(locale);
  const nav = [
    { to: "/experiences", label: t("nav.experiences") },
    { to: "/about", label: t("nav.about") },
    { to: "/contact", label: t("nav.contact") },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-sand-200 bg-sand-50/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link to={localePath(locale, "/")} className="flex items-center gap-2.5">
          <img
            src="/images/logo.png"
            alt="Meet Bali Experience"
            width={40}
            height={40}
            className="h-10 w-10 rounded-full object-cover"
          />
          <span className="font-display text-lg leading-none font-600 text-jungle-800">
            Meet Bali
            <span className="block text-xs font-500 tracking-widest text-gold-600 uppercase">
              Experience
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={localePath(locale, n.to)}
              className={({ isActive }) =>
                `text-sm font-500 transition hover:text-jungle-700 ${
                  isActive ? "text-jungle-700" : "text-jungle-900/70"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <a
          href={WHATSAPP}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-jungle-700 px-4 py-2 text-sm font-500 text-white transition hover:bg-jungle-800"
        >
          {t("nav.whatsapp")}
        </a>
      </div>
    </header>
  );
}

export function SiteFooter({ locale, pathname = "/" }: { locale: Locale; pathname?: string }) {
  const t = makeT(locale);
  const lp = (p: string) => localePath(locale, p);
  return (
    <footer className="mt-20 border-t border-jungle-800 bg-jungle-900 text-sand-100">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <div className="font-display text-xl text-white">Meet Bali Experience</div>
          <p className="mt-1 text-sm tracking-widest text-gold-300 uppercase">{t("home.tagline")}</p>
          <p className="mt-4 max-w-md text-sm text-sand-100/70">
            Authentic Balinese experiences crafted by a passionate local team. Rooted in Tri Hita
            Karana — harmony between people, nature, and the divine.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-600 text-white">Explore</h4>
          <ul className="mt-3 space-y-2 text-sm text-sand-100/70">
            <li><Link to={lp("/experiences")} className="hover:text-gold-300">{t("nav.allExperiences")}</Link></li>
            <li><Link to={lp("/about")} className="hover:text-gold-300">{t("nav.about")}</Link></li>
            <li><Link to={lp("/terms")} className="hover:text-gold-300">{t("nav.terms")}</Link></li>
            <li><Link to={lp("/contact")} className="hover:text-gold-300">{t("nav.contact")}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-600 text-white">{t("nav.contact")}</h4>
          <ul className="mt-3 space-y-2 text-sm text-sand-100/70">
            <li><a href={WHATSAPP} className="hover:text-gold-300">WhatsApp</a></li>
            <li><a href="mailto:hello@meetbaliexperience.com" className="hover:text-gold-300">hello@meetbaliexperience.com</a></li>
            <li>Bali, Indonesia</li>
          </ul>
        </div>
      </div>
      <div className="flex flex-col items-center justify-between gap-3 border-t border-jungle-800 px-5 py-5 text-xs text-sand-100/50 sm:flex-row">
        <span>© {new Date().getFullYear()} Meet Bali Experience. All rights reserved.</span>
        <div className="flex items-center gap-2">
          <span className="text-sand-100/40">{locale === "id" ? "Bahasa" : "Language"}:</span>
          <LanguageSwitcher locale={locale} pathname={pathname} />
        </div>
      </div>
    </footer>
  );
}
