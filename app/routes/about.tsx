import type { Route } from "./+types/about";
import { getLocale } from "~/lib/i18n";
import { buildMeta, canonicalOrigin } from "~/lib/seo";

export function meta({ data }: Route.MetaArgs) {
  const locale = data?.locale ?? "en";
  return buildMeta({
    title: locale === "id" ? "Tentang Kami" : "About Us",
    description:
      locale === "id"
        ? "Meet Bali Experience — tim lokal yang menghadirkan pengalaman Bali autentik berlandaskan filosofi Tri Hita Karana."
        : "Meet Bali Experience — a passionate local team creating authentic Balinese experiences rooted in Tri Hita Karana.",
    origin: data?.origin ?? "",
    path: "/about",
    locale,
  });
}

export async function loader({ context, request }: Route.LoaderArgs) {
  return { locale: getLocale(request), origin: canonicalOrigin(context.cloudflare.env, request) };
}

const COPY = {
  en: {
    tagline: "Discover · Feel · Connect",
    heading: "About Meet Bali Experience",
    p1: "Welcome to Meet Bali Experience, where every journey is more than just travel — it is a connection with Bali's soul. We are a passionate local team dedicated to creating authentic experiences that allow you to truly feel the magic of the Island of the Gods, bringing you closer to the essence of Balinese life, culture, and nature.",
    p2: "Our experiences are designed not only to show you Bali's beauty but to help you understand its stories, traditions, and spirit. Whether you seek adventure, wellness, romance, or cultural immersion, we craft every moment with heart and local wisdom.",
    p3: "We believe travel should be personal, meaningful, and unforgettable. That's why we collaborate with local communities, guides, and artisans to ensure every experience supports sustainable tourism and empowers local people.",
    quote:
      "Rooted in Tri Hita Karana — the balance between humans and nature, humans and each other, and humans with the divine.",
    p4: "Come and explore Bali the way it is meant to be experienced — authentic, soulful, and unforgettable.",
  },
  id: {
    tagline: "Temukan · Rasakan · Terhubung",
    heading: "Tentang Meet Bali Experience",
    p1: "Selamat datang di Meet Bali Experience, di mana setiap perjalanan lebih dari sekadar wisata — ia adalah hubungan dengan jiwa Bali. Kami adalah tim lokal yang penuh semangat, berdedikasi menciptakan pengalaman autentik agar Anda benar-benar merasakan keajaiban Pulau Dewata, membawa Anda lebih dekat pada esensi kehidupan, budaya, dan alam Bali.",
    p2: "Pengalaman kami dirancang bukan hanya untuk menunjukkan keindahan Bali, tetapi juga membantu Anda memahami kisah, tradisi, dan jiwanya. Baik Anda mencari petualangan, kesehatan, romansa, atau pendalaman budaya, kami merangkai setiap momen dengan hati dan kearifan lokal.",
    p3: "Kami percaya perjalanan harus personal, bermakna, dan tak terlupakan. Karena itu kami berkolaborasi dengan masyarakat, pemandu, dan perajin lokal untuk memastikan setiap pengalaman mendukung pariwisata berkelanjutan dan memberdayakan masyarakat lokal.",
    quote:
      "Berakar pada Tri Hita Karana — keseimbangan antara manusia dan alam, manusia dan sesama, serta manusia dengan Sang Pencipta.",
    p4: "Mari jelajahi Bali sebagaimana mestinya dirasakan — autentik, penuh jiwa, dan tak terlupakan.",
  },
};

export default function About({ loaderData }: Route.ComponentProps) {
  const c = COPY[loaderData.locale];
  return (
    <div>
      <section className="relative isolate overflow-hidden bg-jungle-800 text-white">
        <img src="/images/hero.jpg" alt="Bali" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 -z-10 bg-jungle-900/50" />
        <div className="mx-auto max-w-3xl px-5 py-24 text-center">
          <p className="text-sm tracking-[0.3em] text-gold-300 uppercase">{c.tagline}</p>
          <h1 className="mt-4 font-display text-4xl sm:text-5xl">{c.heading}</h1>
        </div>
      </section>

      <article className="mx-auto max-w-3xl space-y-6 px-5 py-16 text-lg leading-relaxed text-jungle-900/75">
        <p>{c.p1}</p>
        <p>{c.p2}</p>
        <p>{c.p3}</p>
        <blockquote className="border-l-4 border-gold-400 pl-5 font-display text-2xl text-jungle-800">
          {c.quote}
        </blockquote>
        <p>{c.p4}</p>
      </article>
    </div>
  );
}
