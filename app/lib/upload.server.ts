/** Image uploads to Cloudflare R2, served back via the /img/* route. */

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

export function isUploadedFile(v: FormDataEntryValue | null): v is File {
  return v instanceof File && v.size > 0;
}

/** Store one uploaded image in R2 and return its public path (`/img/<key>`). */
export async function uploadToR2(env: Env, file: File): Promise<string> {
  if (file.size > MAX_BYTES) {
    throw new Response(`Image too large (max ${MAX_BYTES / 1024 / 1024}MB)`, { status: 413 });
  }
  const type = file.type || "application/octet-stream";
  if (!ALLOWED.has(type)) {
    throw new Response(`Unsupported image type: ${type}`, { status: 415 });
  }
  const ext = EXT[type] ?? "bin";
  const key = `uploads/${crypto.randomUUID()}.${ext}`;
  await env.R2.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" },
  });
  return `/img/${key}`;
}

/**
 * Apply uploaded files to a tour/category form before parsing:
 * - a single `heroImageFile` overrides the `heroImage` text field
 * - multiple `galleryFiles` are appended to the `images` textarea (one path per line)
 */
export async function applyImageUploads(env: Env, form: FormData): Promise<void> {
  const hero = form.get("heroImageFile");
  if (isUploadedFile(hero)) {
    form.set("heroImage", await uploadToR2(env, hero));
  }

  const gallery = form.getAll("galleryFiles").filter(isUploadedFile);
  if (gallery.length) {
    const uploaded = await Promise.all(gallery.map((f) => uploadToR2(env, f)));
    const existing = String(form.get("images") ?? "").trim();
    form.set("images", [existing, ...uploaded].filter(Boolean).join("\n"));
  }
}
