/**
 * Secret bindings (set via `wrangler secret put` in prod, `.dev.vars` locally).
 * Merged into the generated `Env` interface from `wrangler types`.
 */
interface Env {
  XENDIT_SECRET_KEY: string;
  XENDIT_CALLBACK_TOKEN: string;
  ADMIN_PASSWORD?: string;
}
