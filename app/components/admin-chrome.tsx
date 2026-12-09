import { Link, NavLink, Form } from "react-router";

const NAV = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/bookings", label: "Bookings", end: false },
  { to: "/admin/tours", label: "Experiences", end: false },
  { to: "/admin/categories", label: "Categories", end: false },
];

function navItemClass({ isActive }: { isActive: boolean }) {
  return `rounded-lg px-3 py-2 text-sm font-500 whitespace-nowrap transition ${
    isActive ? "bg-jungle-700 text-white" : "text-jungle-900/70 hover:bg-jungle-50"
  }`;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-sand-50 md:flex-row">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 border-b border-sand-200 bg-white md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link to="/admin" className="font-display text-lg text-jungle-800">
            Meet Bali <span className="text-xs tracking-widest text-gold-600 uppercase">Admin</span>
          </Link>
          <div className="flex items-center gap-2 text-sm">
            <Link to="/" className="text-jungle-900/60">Site</Link>
            <Form method="post" action="/admin/logout">
              <button className="text-red-600">Log out</button>
            </Form>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={navItemClass}>
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Desktop sidebar */}
      <aside className="hidden w-56 flex-col border-r border-sand-200 bg-white md:flex">
        <div className="border-b border-sand-200 p-5">
          <Link to="/admin" className="font-display text-lg text-jungle-800">
            Meet Bali
          </Link>
          <p className="text-xs tracking-widest text-gold-600 uppercase">Admin</p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={(s) => `block ${navItemClass(s)}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-sand-200 p-3">
          <Link to="/" className="block rounded-lg px-3 py-2 text-sm text-jungle-900/60 hover:bg-jungle-50">
            ← View site
          </Link>
          <Form method="post" action="/admin/logout">
            <button className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
              Log out
            </button>
          </Form>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex items-center justify-between">
      <h1 className="font-display text-2xl text-jungle-800">{title}</h1>
      {action}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    paid: "bg-jungle-100 text-jungle-700",
    pending: "bg-gold-100 text-gold-700",
    expired: "bg-stone-100 text-stone-500",
    cancelled: "bg-stone-100 text-stone-500",
    failed: "bg-red-100 text-red-600",
  };
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-500 capitalize ${map[status] ?? "bg-stone-100 text-stone-600"}`}>
      {status}
    </span>
  );
}
