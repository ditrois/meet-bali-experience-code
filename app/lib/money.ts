/** Format whole-rupiah integer as "Rp 450.000". */
export function formatIdr(amount: number): string {
  return "Rp " + amount.toLocaleString("id-ID");
}

/** Compact USD estimate for international visitors (display only, not charged). */
const IDR_PER_USD = 16000;
export function approxUsd(amountIdr: number): string {
  const usd = Math.round(amountIdr / IDR_PER_USD);
  return `≈ $${usd}`;
}

export const PRICE_UNIT_LABEL: Record<string, string> = {
  person: "per person",
  pax: "per pax",
  couple: "per couple",
};

export function unitLabel(unit: string): string {
  return PRICE_UNIT_LABEL[unit] ?? "per person";
}

/** Noun for the quantity selector based on price unit. */
export function paxLabel(unit: string, locale: "en" | "id" = "en"): string {
  if (locale === "id") {
    return unit === "couple" ? "Pasangan" : unit === "pax" ? "Peserta" : "Tamu";
  }
  return unit === "couple" ? "Couples" : unit === "pax" ? "Participants" : "Guests";
}
