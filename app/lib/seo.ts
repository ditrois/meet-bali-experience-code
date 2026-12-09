import { type Locale, localePath } from "./i18n";

export const SITE_NAME = "Meet Bali Experience";
const DEFAULT_IMAGE = "/images/og-default.jpg"; // dedicated 1200x630 share image

export function getOrigin(request: Request): string {
  return new URL(request.url).origin;
}

/**
 * Canonical origin: prefer the configured production domain (SITE_URL) so
 * canonical/OG/sitemap URLs don't point at a *.workers.dev or localhost host.
 */
export function canonicalOrigin(env: Env, request: Request): string {
  const s = (env as { SITE_URL?: string }).SITE_URL;
  if (s && /^https?:\/\//.test(s)) return s.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

function abs(origin: string, path: string): string {
  if (!path) return origin;
  return path.startsWith("http") ? path : origin + path;
}

/** Trim a description to ~155 chars on a word boundary for search snippets. */
export function clampDescription(s: string, max = 155): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 60 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:!?\s]+$/, "") + "…";
}

type MetaInput = {
  title: string;
  description: string;
  origin: string;
  path: string; // BASE (English) path, e.g. "/tour/x" or "/"
  image?: string | null;
  locale: Locale;
  type?: "website" | "article" | "product";
};

/** Full SEO meta: title, description, canonical, hreflang, Open Graph, Twitter. */
export function buildMeta(input: MetaInput) {
  const { title, origin, path, image, locale, type = "website" } = input;
  const description = clampDescription(input.description);
  const usingDefaultImage = !image;
  const img = abs(origin, image || DEFAULT_IMAGE);
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`;

  const enUrl = abs(origin, localePath("en", path));
  const idUrl = abs(origin, localePath("id", path));
  const selfUrl = locale === "id" ? idUrl : enUrl;

  const tags: Array<Record<string, unknown>> = [
    { title: fullTitle },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: selfUrl },
    // hreflang alternates (distinct URLs per language)
    { tagName: "link", rel: "alternate", hreflang: "en", href: enUrl },
    { tagName: "link", rel: "alternate", hreflang: "id", href: idUrl },
    { tagName: "link", rel: "alternate", hreflang: "x-default", href: enUrl },
    // Open Graph
    { property: "og:type", content: type },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:url", content: selfUrl },
    { property: "og:image", content: img },
    { property: "og:locale", content: locale === "id" ? "id_ID" : "en_US" },
    { property: "og:locale:alternate", content: locale === "id" ? "en_US" : "id_ID" },
    // Twitter
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: img },
  ];

  // The dedicated share image has known dimensions; declare them for richer cards.
  if (usingDefaultImage) {
    tags.push(
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
    );
  }
  return tags;
}

/** A JSON-LD <script> meta descriptor (React Router renders `script:ld+json`). */
export function jsonLd(data: Record<string, unknown>) {
  return { "script:ld+json": data };
}

export function organizationLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: SITE_NAME,
    url: origin,
    logo: abs(origin, "/images/logo.png"),
    image: abs(origin, DEFAULT_IMAGE),
    description:
      "Authentic Balinese tours and experiences crafted by a passionate local team — adventure, culture, wellness, and romance.",
    address: {
      "@type": "PostalAddress",
      addressRegion: "Bali",
      addressCountry: "ID",
    },
    areaServed: "Bali, Indonesia",
    sameAs: [] as string[],
  };
}

export function websiteLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: origin,
  };
}

export function breadcrumbLd(origin: string, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(origin, it.path),
    })),
  };
}

export function tourLd(
  origin: string,
  tour: {
    slug: string;
    title: string;
    overview: string;
    priceIdr: number;
    heroImage: string | null;
    images: string[];
  },
) {
  const images = [tour.heroImage, ...tour.images].filter(Boolean).map((p) => abs(origin, p as string));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: tour.title,
    description: tour.overview,
    image: images.length ? images : [abs(origin, DEFAULT_IMAGE)],
    brand: { "@type": "Brand", name: SITE_NAME },
    category: "Tours & Experiences",
    offers: {
      "@type": "Offer",
      price: tour.priceIdr,
      priceCurrency: "IDR",
      availability: "https://schema.org/InStock",
      url: abs(origin, `/tour/${tour.slug}`),
    },
  };
}
