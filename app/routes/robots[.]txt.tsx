import type { Route } from "./+types/robots[.]txt";
import { canonicalOrigin } from "~/lib/seo";

export async function loader({ context, request }: Route.LoaderArgs) {
  const origin = canonicalOrigin(context.cloudflare.env, request);
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /booking/",
    "Disallow: /id/booking/",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
