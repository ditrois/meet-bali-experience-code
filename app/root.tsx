import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useLocation,
  useRouteLoaderData,
} from "react-router";
import type { Route } from "./+types/root";
import stylesheet from "./app.css?url";
import { SiteHeader, SiteFooter } from "./components/chrome";
import { getLocale } from "./lib/i18n";

export function loader({ request }: Route.LoaderArgs) {
  return { locale: getLocale(request) };
}

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap",
  },
  { rel: "stylesheet", href: stylesheet },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");
  return (
    <html lang={data?.locale ?? "en"}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  const { pathname } = useLocation();
  const locale = loaderData?.locale ?? "en";
  // Admin has its own chrome; suppress the public header/footer there.
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  if (isAdmin) return <Outlet />;
  return (
    <>
      <SiteHeader locale={locale} />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter locale={locale} pathname={pathname} />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Something went wrong";
  let details = "An unexpected error occurred.";
  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "Page not found" : `${error.status}`;
    details =
      error.status === 404
        ? "We couldn't find that page. It may have moved or never existed."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-32 text-center">
      <p className="font-display text-6xl text-jungle-700">{message}</p>
      <p className="mt-4 text-jungle-600">{details}</p>
      <a
        href="/"
        className="mt-8 inline-block rounded-full bg-jungle-700 px-6 py-3 text-white hover:bg-jungle-800"
      >
        Back to home
      </a>
    </div>
  );
}
