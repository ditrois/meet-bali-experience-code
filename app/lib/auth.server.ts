import { redirect } from "react-router";

const COOKIE = "mbe_admin";
const SESSION_TTL = 60 * 60 * 12; // 12 hours
const KV_PREFIX = "admin-session:";

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

export function checkPassword(env: Env, password: string): boolean {
  const expected = env.ADMIN_PASSWORD;
  if (!expected) return false;
  return timingSafeEqual(password, expected);
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function getSessionId(request: Request): string | null {
  return parseCookies(request.headers.get("Cookie"))[COOKIE] ?? null;
}

export async function createAdminSession(env: Env, isSecure: boolean): Promise<string> {
  const id = crypto.randomUUID();
  await env.KV.put(KV_PREFIX + id, "1", { expirationTtl: SESSION_TTL });
  const attrs = [
    `${COOKIE}=${id}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL}`,
  ];
  if (isSecure) attrs.push("Secure");
  return attrs.join("; ");
}

export async function destroyAdminSession(env: Env, request: Request): Promise<string> {
  const id = getSessionId(request);
  if (id) await env.KV.delete(KV_PREFIX + id);
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function isAuthenticated(env: Env, request: Request): Promise<boolean> {
  const id = getSessionId(request);
  if (!id) return false;
  return (await env.KV.get(KV_PREFIX + id)) !== null;
}

/** Guard for admin loaders/actions — redirects to login when unauthenticated. */
export async function requireAdmin(env: Env, request: Request): Promise<void> {
  if (!(await isAuthenticated(env, request))) {
    const from = new URL(request.url).pathname;
    throw redirect(`/admin/login?from=${encodeURIComponent(from)}`);
  }
}
