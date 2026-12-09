import { redirect } from "react-router";
import type { Route } from "./+types/admin.logout";
import { destroyAdminSession } from "~/lib/auth.server";

export async function action({ context, request }: Route.ActionArgs) {
  const cookie = await destroyAdminSession(context.cloudflare.env, request);
  return redirect("/admin/login", { headers: { "Set-Cookie": cookie } });
}

export async function loader() {
  return redirect("/admin");
}
