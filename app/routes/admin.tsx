import { Outlet } from "react-router";
import type { Route } from "./+types/admin";
import { requireAdmin } from "~/lib/auth.server";
import { AdminShell } from "~/components/admin-chrome";

export async function loader({ context, request }: Route.LoaderArgs) {
  await requireAdmin(context.cloudflare.env, request);
  return null;
}

export default function AdminLayout() {
  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}
