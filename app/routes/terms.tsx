import type { Route } from "./+types/terms";
import { getLocale } from "~/lib/i18n";
import { buildMeta, canonicalOrigin } from "~/lib/seo";

export function meta({ data }: Route.MetaArgs) {
  const locale = data?.locale ?? "en";
  return buildMeta({
    title: locale === "id" ? "Syarat & Ketentuan" : "Terms & Conditions",
    description:
      locale === "id"
        ? "Syarat & ketentuan pemesanan pengalaman bersama Meet Bali Experience — pembayaran, pembatalan, penjemputan, dan etiket."
        : "Booking terms & conditions for Meet Bali Experience — payment, cancellation, pickup, and etiquette.",
    origin: data?.origin ?? "",
    path: "/terms",
    locale,
  });
}

export async function loader({ context, request }: Route.LoaderArgs) {
  return { locale: getLocale(request), origin: canonicalOrigin(context.cloudflare.env, request) };
}

const SECTIONS = {
  en: {
    title: "Terms & Conditions",
    intro: "Please read these terms carefully before booking an experience with us.",
    groups: [
      {
        h: "Booking & Payment",
        items: [
          "All bookings are made through our website and confirmed once full payment is received via our secure payment partner, Xendit (QRIS, e-wallets, cards, and bank transfer).",
          "Prices are listed in Indonesian Rupiah (IDR). Card networks handle currency conversion for international guests.",
          "A booking is only confirmed after payment; unpaid holds are released automatically after 30 minutes.",
        ],
      },
      {
        h: "Cancellation & Refunds",
        items: [
          "Free cancellation up to 24 hours before the experience start time — full refund.",
          "Cancellations made on the same day as the activity are charged a 50% fee.",
          "No-shows are non-refundable.",
        ],
      },
      {
        h: "Schedule & Pickup",
        items: [
          "Complimentary hotel pickup and drop-off is available in Ubud, Sanur, Kuta, Seminyak, Legian, Jimbaran, Nusa Dua, Denpasar, and Canggu. Other areas may incur a surcharge — we'll confirm after booking.",
          "Itineraries may be adjusted for weather, traffic, or local ceremony schedules. We always prioritize your safety and experience.",
          "Please provide your accommodation details and contact number (WhatsApp) when booking.",
        ],
      },
      {
        h: "Health, Safety & Etiquette",
        items: [
          "Some experiences involve moderate walking, steps, or uneven paths. Please review each experience's details.",
          "Menstruating women are, by Balinese custom, not permitted to enter the main temple areas.",
          "Modest attire is required at temples; sarongs are provided on-site where needed.",
          "Certain adventure activities have minimum age and health requirements stated on the experience page.",
        ],
      },
      {
        h: "Responsibility",
        items: [
          "Meet Bali Experience acts with care for your safety but is not liable for personal loss, injury, or delays caused by circumstances beyond our control.",
          "We are committed to sustainable, respectful tourism that supports local communities and preserves Bali's culture and environment.",
        ],
      },
    ],
  },
  id: {
    title: "Syarat & Ketentuan",
    intro: "Mohon baca syarat berikut dengan saksama sebelum memesan pengalaman bersama kami.",
    groups: [
      {
        h: "Pemesanan & Pembayaran",
        items: [
          "Semua pemesanan dilakukan melalui situs kami dan dikonfirmasi setelah pembayaran penuh diterima melalui mitra pembayaran aman kami, Xendit (QRIS, e-wallet, kartu, dan transfer bank).",
          "Harga tercantum dalam Rupiah (IDR). Jaringan kartu menangani konversi mata uang untuk tamu internasional.",
          "Pemesanan hanya dikonfirmasi setelah pembayaran; tahanan yang belum dibayar dilepaskan otomatis setelah 30 menit.",
        ],
      },
      {
        h: "Pembatalan & Pengembalian Dana",
        items: [
          "Pembatalan gratis hingga 24 jam sebelum waktu mulai — pengembalian dana penuh.",
          "Pembatalan pada hari yang sama dengan aktivitas dikenakan biaya 50%.",
          "Ketidakhadiran tidak dapat dikembalikan dananya.",
        ],
      },
      {
        h: "Jadwal & Penjemputan",
        items: [
          "Penjemputan dan pengantaran hotel gratis tersedia di Ubud, Sanur, Kuta, Seminyak, Legian, Jimbaran, Nusa Dua, Denpasar, dan Canggu. Area lain mungkin dikenakan biaya tambahan — akan kami konfirmasi setelah pemesanan.",
          "Itinerary dapat disesuaikan karena cuaca, lalu lintas, atau jadwal upacara lokal. Kami selalu mengutamakan keselamatan dan pengalaman Anda.",
          "Mohon berikan detail akomodasi dan nomor kontak (WhatsApp) saat memesan.",
        ],
      },
      {
        h: "Kesehatan, Keselamatan & Etika",
        items: [
          "Beberapa pengalaman melibatkan jalan kaki sedang, tangga, atau jalur tidak rata. Mohon tinjau detail tiap pengalaman.",
          "Sesuai adat Bali, perempuan yang sedang menstruasi tidak diperkenankan memasuki area utama pura.",
          "Pakaian sopan diwajibkan di pura; kain sarung disediakan di lokasi bila diperlukan.",
          "Aktivitas petualangan tertentu memiliki persyaratan usia dan kesehatan minimum yang tercantum di halaman pengalaman.",
        ],
      },
      {
        h: "Tanggung Jawab",
        items: [
          "Meet Bali Experience bertindak dengan menjaga keselamatan Anda namun tidak bertanggung jawab atas kehilangan pribadi, cedera, atau keterlambatan akibat keadaan di luar kendali kami.",
          "Kami berkomitmen pada pariwisata yang berkelanjutan dan menghormati, yang mendukung masyarakat lokal serta melestarikan budaya dan lingkungan Bali.",
        ],
      },
    ],
  },
};

export default function Terms({ loaderData }: Route.ComponentProps) {
  const data = SECTIONS[loaderData.locale];
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-4xl text-jungle-800">{data.title}</h1>
      <p className="mt-3 text-jungle-900/60">{data.intro}</p>
      <div className="mt-10 space-y-10">
        {data.groups.map((s) => (
          <section key={s.h}>
            <h2 className="font-display text-2xl text-jungle-800">{s.h}</h2>
            <ul className="mt-3 space-y-2.5 text-jungle-900/75">
              {s.items.map((it, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1 text-gold-500">•</span>
                  <span>{it}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
