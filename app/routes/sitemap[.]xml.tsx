import type { Route } from "./+types/sitemap[.]xml";
import { eq } from "drizzle-orm";
import { getDb, tours, categories } from "~/db";
import { canonicalOrigin } from "~/lib/seo";
import { localePath } from "~/lib/i18n";

function xmlEscape(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const origin = canonicalOrigin(env, request);
  const db = getDb(env);
  const lastmod = new Date().toISOString().slice(0, 10);

  const [cats, activeTours] = await Promise.all([
    db.select({ slug: categories.slug }).from(categories),
    db.select({ slug: tours.slug, hero: tours.heroImage }).from(tours).where(eq(tours.active, true)),
  ]);

  type Entry = { path: string; priority: string; image?: string | null };
  const entries: Entry[] = [
    { path: "/", priority: "1.0" },
    { path: "/experiences", priority: "0.8" },
    { path: "/about", priority: "0.5" },
    { path: "/contact", priority: "0.5" },
    { path: "/terms", priority: "0.4" },
    ...cats.map((c) => ({ path: `/experiences/${c.slug}`, priority: "0.8" })),
    ...activeTours.map((t) => ({ path: `/tour/${t.slug}`, priority: "0.7", image: t.hero })),
  ];

  const abs = (p: string) => (p.startsWith("http") ? p : origin + p);

  function urlBlock(e: Entry, locale: "en" | "id") {
    const enUrl = abs(localePath("en", e.path));
    const idUrl = abs(localePath("id", e.path));
    const self = locale === "id" ? idUrl : enUrl;
    const image = e.image
      ? `\n    <image:image><image:loc>${xmlEscape(abs(e.image))}</image:loc></image:image>`
      : "";
    return (
      `  <url>\n` +
      `    <loc>${self}</loc>\n` +
      `    <lastmod>${lastmod}</lastmod>\n` +
      `    <changefreq>weekly</changefreq>\n` +
      `    <priority>${e.priority}</priority>\n` +
      `    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}"/>\n` +
      `    <xhtml:link rel="alternate" hreflang="id" href="${idUrl}"/>\n` +
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}"/>` +
      image +
      `\n  </url>`
    );
  }

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ` +
    `xmlns:xhtml="http://www.w3.org/1999/xhtml" ` +
    `xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    entries.flatMap((e) => [urlBlock(e, "en"), urlBlock(e, "id")]).join("\n") +
    `\n</urlset>\n`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
