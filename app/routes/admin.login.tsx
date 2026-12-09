import { redirect, Form, useSearchParams } from "react-router";
import type { Route } from "./+types/admin.login";
import {
  checkPassword,
  createAdminSession,
  isAuthenticated,
} from "~/lib/auth.server";

export function meta() {
  return [{ title: "Admin Login — Meet Bali Experience" }];
}

export async function loader({ context, request }: Route.LoaderArgs) {
  if (await isAuthenticated(context.cloudflare.env, request)) {
    throw redirect("/admin");
  }
  return null;
}

export async function action({ context, request }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const form = await request.formData();
  const password = String(form.get("password") ?? "");
  const from = String(form.get("from") ?? "/admin");

  if (!checkPassword(env, password)) {
    return { error: "Incorrect password." };
  }

  const isSecure = new URL(request.url).protocol === "https:";
  const cookie = await createAdminSession(env, isSecure);
  const dest = from.startsWith("/admin") ? from : "/admin";
  return redirect(dest, { headers: { "Set-Cookie": cookie } });
}

export default function AdminLogin({ actionData }: Route.ComponentProps) {
  const [params] = useSearchParams();
  return (
    <div className="flex min-h-screen items-center justify-center bg-jungle-900 px-5">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="font-display text-2xl text-jungle-800">Admin sign in</h1>
        <p className="mt-1 text-sm text-jungle-900/60">Meet Bali Experience dashboard</p>
        <Form method="post" className="mt-6 space-y-4">
          <input type="hidden" name="from" value={params.get("from") ?? "/admin"} />
          <input
            type="password"
            name="password"
            required
            autoFocus
            placeholder="Password"
            className="w-full rounded-lg border border-sand-200 px-3 py-2.5 outline-none focus:border-jungle-500"
          />
          {actionData?.error && (
            <p className="text-sm text-red-600">{actionData.error}</p>
          )}
          <button
            type="submit"
            className="w-full rounded-full bg-jungle-700 py-3 font-600 text-white hover:bg-jungle-800"
          >
            Sign in
          </button>
        </Form>
      </div>
    </div>
  );
}
