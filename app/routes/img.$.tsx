import type { Route } from "./+types/img.$";

/** Serve an image stored in R2 (uploaded via admin). Path: /img/<key>. */
export async function loader({ context, params, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const key = params["*"];
  if (!key) throw new Response("Not found", { status: 404 });

  const object = await env.R2.get(key);
  if (!object) throw new Response("Not found", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  if (!headers.has("Cache-Control")) {
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
  }

  // Honor conditional requests for cheap revalidation.
  if (request.headers.get("If-None-Match") === object.httpEtag) {
    return new Response(null, { status: 304, headers });
  }

  return new Response(object.body, { headers });
}
