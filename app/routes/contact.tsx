import type { Route } from "./+types/contact";
import { getLocale } from "~/lib/i18n";
import { buildMeta, canonicalOrigin } from "~/lib/seo";

const WHATSAPP = "https://wa.me/6281000000000";

export function meta({ data }: Route.MetaArgs) {
  const locale = data?.locale ?? "en";
  return buildMeta({
    title: locale === "id" ? "Kontak" : "Contact",
    description:
      locale === "id"
        ? "Hubungi tim lokal Meet Bali Experience via WhatsApp atau email untuk merencanakan perjalanan Bali Anda."
        : "Get in touch with the Meet Bali Experience local team via WhatsApp or email to plan your Bali journey.",
    origin: data?.origin ?? "",
    path: "/contact",
    locale,
  });
}

export async function loader({ context, request }: Route.LoaderArgs) {
  return { locale: getLocale(request), origin: canonicalOrigin(context.cloudflare.env, request) };
}

const COPY = {
  en: {
    heading: "Get in touch",
    intro:
      "Planning a custom itinerary or have a question? Our local team is happy to help — we usually reply within a few hours.",
    waText: "The fastest way to reach us. Tap to start a chat.",
    emailText: "hello@meetbaliexperience.com",
    locHead: "Bali, Indonesia",
    locText:
      "We craft experiences across the island — from Ubud's rice terraces to Uluwatu's cliffs. Tell us what you dream of, and we'll make it happen.",
  },
  id: {
    heading: "Hubungi kami",
    intro:
      "Merencanakan itinerary khusus atau punya pertanyaan? Tim lokal kami siap membantu — biasanya kami membalas dalam beberapa jam.",
    waText: "Cara tercepat menghubungi kami. Ketuk untuk mulai chat.",
    emailText: "hello@meetbaliexperience.com",
    locHead: "Bali, Indonesia",
    locText:
      "Kami merangkai pengalaman di seluruh pulau — dari sawah Ubud hingga tebing Uluwatu. Ceritakan impian Anda, dan kami wujudkan.",
  },
};

export default function Contact({ loaderData }: Route.ComponentProps) {
  const c = COPY[loaderData.locale];
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-4xl text-jungle-800">{c.heading}</h1>
      <p className="mt-3 text-jungle-900/65">{c.intro}</p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        <a href={WHATSAPP} target="_blank" rel="noreferrer"
          className="rounded-2xl border border-sand-200 bg-white p-6 transition hover:border-jungle-300 hover:shadow-sm">
          <div className="text-2xl">💬</div>
          <h2 className="mt-3 font-display text-xl text-jungle-800">WhatsApp</h2>
          <p className="mt-1 text-sm text-jungle-900/60">{c.waText}</p>
        </a>
        <a href="mailto:hello@meetbaliexperience.com"
          className="rounded-2xl border border-sand-200 bg-white p-6 transition hover:border-jungle-300 hover:shadow-sm">
          <div className="text-2xl">✉️</div>
          <h2 className="mt-3 font-display text-xl text-jungle-800">Email</h2>
          <p className="mt-1 text-sm text-jungle-900/60">{c.emailText}</p>
        </a>
      </div>

      <div className="mt-6 rounded-2xl bg-jungle-800 p-8 text-sand-100">
        <h2 className="font-display text-xl text-white">{c.locHead}</h2>
        <p className="mt-2 text-sm text-sand-100/75">{c.locText}</p>
      </div>
    </div>
  );
}
