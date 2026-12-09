import { createRequestHandler } from "react-router";
import { releaseExpiredHolds } from "../app/lib/holds.server";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: {
      env: Env;
      ctx: ExecutionContext;
    };
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  fetch(request, env, ctx) {
    return requestHandler(request, {
      cloudflare: { env, ctx },
    });
  },

  // Cron Trigger: release expired unpaid booking holds back to inventory.
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(releaseExpiredHolds(env));
  },
} satisfies ExportedHandler<Env>;
