import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  // Admin (login/logout sit outside the guarded layout)
  route("admin/login", "routes/admin.login.tsx"),
  route("admin/logout", "routes/admin.logout.tsx"),
  route("admin", "routes/admin.tsx", [
    index("routes/admin.dashboard.tsx"),
    route("bookings", "routes/admin.bookings.tsx"),
    route("tours", "routes/admin.tours.tsx"),
    route("tours/new", "routes/admin.tour-new.tsx"),
    route("tours/:slug", "routes/admin.tour-edit.tsx"),
    route("categories", "routes/admin.categories.tsx"),
  ]),
  route("experiences", "routes/experiences.tsx"),
  route("experiences/:category", "routes/category.tsx"),
  route("tour/:slug", "routes/tour.tsx"),
  route("tour/:slug/checkout", "routes/checkout.tsx"),
  route("booking/:id", "routes/booking-status.tsx"),
  route("about", "routes/about.tsx"),
  route("terms", "routes/terms.tsx"),
  route("contact", "routes/contact.tsx"),

  // Indonesian (/id) — same modules, locale derived from the path
  route("id", "routes/id.home.tsx"),
  route("id/experiences", "routes/id.experiences.tsx"),
  route("id/experiences/:category", "routes/id.category.tsx"),
  route("id/tour/:slug", "routes/id.tour.tsx"),
  route("id/tour/:slug/checkout", "routes/id.checkout.tsx"),
  route("id/booking/:id", "routes/id.booking.tsx"),
  route("id/about", "routes/id.about.tsx"),
  route("id/terms", "routes/id.terms.tsx"),
  route("id/contact", "routes/id.contact.tsx"),

  route("sitemap.xml", "routes/sitemap[.]xml.tsx"),
  route("robots.txt", "routes/robots[.]txt.tsx"),
  route("img/*", "routes/img.$.tsx"),
  route("api/xendit/webhook", "routes/api.xendit.webhook.tsx"),
] satisfies RouteConfig;
