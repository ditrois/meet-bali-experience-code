export type Locale = "en" | "id";
export const LOCALES: Locale[] = ["en", "id"];
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(v: string | null | undefined): v is Locale {
  return v === "en" || v === "id";
}

/**
 * Locale from the URL path. English lives at the root; Indonesian under `/id`.
 * e.g. `/id`, `/id/tour/x` → "id"; everything else → "en".
 */
export function getLocale(request: Request): Locale {
  const p = new URL(request.url).pathname;
  return p === "/id" || p.startsWith("/id/") ? "id" : "en";
}

export function getLocaleFromPathname(pathname: string): Locale {
  return pathname === "/id" || pathname.startsWith("/id/") ? "id" : "en";
}

/** Prefix a base path (English) for the given locale. */
export function localePath(locale: Locale, path: string): string {
  if (locale !== "id") return path || "/";
  if (path === "/" || path === "") return "/id";
  return "/id" + path;
}

/** Strip the `/id` prefix to get the canonical (English) base path. */
export function basePath(pathname: string): string {
  if (pathname === "/id") return "/";
  if (pathname.startsWith("/id/")) return pathname.slice(3) || "/";
  return pathname || "/";
}

/** Same page under the other locale (for the language switcher). */
export function switchLocalePath(pathname: string, search: string, target: Locale): string {
  return localePath(target, basePath(pathname)) + (search || "");
}

/** Pick a localized value, falling back to English when the translation is empty. */
export function pick(en: string, id: string | null | undefined, locale: Locale): string {
  if (locale === "id" && id && id.trim()) return id;
  return en;
}

/** Pick a localized JSON array string, falling back to English. */
export function pickList(enJson: string, idJson: string | null | undefined, locale: Locale): string {
  if (locale === "id" && idJson && idJson.trim() && idJson.trim() !== "[]") return idJson;
  return enJson;
}

// ---- UI string dictionary -------------------------------------------------

type Dict = Record<string, { en: string; id: string }>;

const STRINGS: Dict = {
  "nav.experiences": { en: "Experiences", id: "Pengalaman" },
  "nav.about": { en: "About", id: "Tentang" },
  "nav.contact": { en: "Contact", id: "Kontak" },
  "nav.whatsapp": { en: "Chat on WhatsApp", id: "Chat WhatsApp" },
  "nav.allExperiences": { en: "All Experiences", id: "Semua Pengalaman" },
  "nav.terms": { en: "Terms & Conditions", id: "Syarat & Ketentuan" },

  "home.tagline": { en: "Discover · Feel · Connect", id: "Temukan · Rasakan · Terhubung" },
  "home.heroTitle": {
    en: "Experience the soul of Bali, the way it's meant to be",
    id: "Rasakan jiwa Bali, sebagaimana mestinya",
  },
  "home.heroSub": {
    en: "Authentic experiences guided by passionate locals — adventure, culture, wellness, and romance, all crafted with heart and local wisdom.",
    id: "Pengalaman autentik dipandu oleh masyarakat lokal — petualangan, budaya, kesehatan, dan romansa, dirancang dengan hati dan kearifan lokal.",
  },
  "home.exploreCta": { en: "Explore Experiences", id: "Jelajahi Pengalaman" },
  "home.browseCta": { en: "Browse by Category", id: "Lihat per Kategori" },
  "home.chooseTitle": { en: "Choose your experience", id: "Pilih pengalaman Anda" },
  "home.chooseSub": { en: "Eight ways to connect with the Island of the Gods.", id: "Delapan cara terhubung dengan Pulau Dewata." },
  "home.signature": { en: "Signature experiences", id: "Pengalaman unggulan" },
  "home.viewAll": { en: "View all", id: "Lihat semua" },
  "home.whyTitle": { en: "Why choose Meet Bali Experience", id: "Mengapa memilih Meet Bali Experience" },

  "common.viewAll": { en: "View all", id: "Lihat semua" },
  "common.explore": { en: "Explore", id: "Jelajahi" },
  "common.from": { en: "from", id: "mulai" },

  "tour.overview": { en: "Overview", id: "Ringkasan" },
  "tour.highlights": { en: "Highlights", id: "Sorotan" },
  "tour.included": { en: "What's included", id: "Termasuk" },
  "tour.notIncluded": { en: "Not included", id: "Tidak termasuk" },
  "tour.selectDate": { en: "Select date", id: "Pilih tanggal" },
  "tour.total": { en: "Total", id: "Total" },
  "tour.yourDetails": { en: "Your details", id: "Data Anda" },
  "tour.fullName": { en: "Full name", id: "Nama lengkap" },
  "tour.email": { en: "Email", id: "Email" },
  "tour.phone": { en: "Phone / WhatsApp", id: "Telepon / WhatsApp" },
  "tour.pickup": { en: "Hotel / pickup area (optional)", id: "Hotel / area penjemputan (opsional)" },
  "tour.requests": { en: "Special requests (optional)", id: "Permintaan khusus (opsional)" },
  "tour.bookPay": { en: "Book & Pay", id: "Pesan & Bayar" },
  "tour.secure": {
    en: "Secure payment via Xendit · QRIS, e-wallet, cards & bank transfer",
    id: "Pembayaran aman via Xendit · QRIS, e-wallet, kartu & transfer bank",
  },
  "tour.alsoLike": { en: "You may also like", id: "Anda mungkin juga suka" },
  "tour.instantConfirm": { en: "Instant confirmation", id: "Konfirmasi instan" },
  "tour.localGuide": { en: "Local guide", id: "Pemandu lokal" },

  "booking.confirmed": { en: "Booking confirmed!", id: "Pemesanan dikonfirmasi!" },
  "booking.confirmedSub": {
    en: "Thank you — your experience is booked. Our team will contact you shortly to confirm the details.",
    id: "Terima kasih — pengalaman Anda telah dipesan. Tim kami akan segera menghubungi Anda untuk mengonfirmasi detailnya.",
  },
  "booking.awaiting": { en: "Awaiting payment", id: "Menunggu pembayaran" },
  "booking.awaitingSub": {
    en: "Your spot is held for 30 minutes. Complete payment to confirm.",
    id: "Tempat Anda ditahan selama 30 menit. Selesaikan pembayaran untuk konfirmasi.",
  },
  "booking.continue": { en: "Continue to payment", id: "Lanjut ke pembayaran" },
  "booking.experience": { en: "Experience", id: "Pengalaman" },
  "booking.date": { en: "Date", id: "Tanggal" },
  "booking.guests": { en: "Guests", id: "Tamu" },
  "booking.ref": { en: "Booking ref", id: "Kode pesanan" },
  "booking.leadGuest": { en: "Lead guest", id: "Tamu utama" },
  "booking.browseMore": { en: "Browse more experiences", id: "Jelajahi pengalaman lain" },
};

export function makeT(locale: Locale) {
  return (key: keyof typeof STRINGS | string): string => {
    const entry = STRINGS[key];
    if (!entry) return key;
    return entry[locale] ?? entry.en;
  };
}

export type T = ReturnType<typeof makeT>;
