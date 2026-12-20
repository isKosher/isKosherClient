import type { BusinessPhoto, KosherCertificate, KosherSupervisor, KosherType } from "@/types";

/**
 * Presentation helpers for kashrut data.
 *
 * The API returns placeholder records (every field `null`) when a business has no
 * photos, certificates or supervisors. These helpers filter those out so the UI
 * never presents "N/A" or invented information as if it were real data.
 */

export type FoodCategory = "meat" | "dairy" | "parve";

export const FOOD_CATEGORY: Record<string, { key: FoodCategory; label: string }> = {
  בשרי: { key: "meat", label: "בשרי" },
  חלבי: { key: "dairy", label: "חלבי" },
  פרווה: { key: "parve", label: "פרווה" },
};

export function foodCategory(name: string): { key: FoodCategory | null; label: string } {
  return FOOD_CATEGORY[(name ?? "").trim()] ?? { key: null, label: name };
}

/** Real photos only (drops `{url: null}` placeholders and empty strings). */
export function realPhotos(photos: BusinessPhoto[] | null | undefined): BusinessPhoto[] {
  return (photos ?? []).filter((p): p is BusinessPhoto => !!p && typeof p.url === "string" && p.url.trim() !== "");
}

export function realKosherTypes(types: KosherType[] | null | undefined): KosherType[] {
  return (types ?? []).filter((t) => !!t && typeof t.name === "string" && t.name.trim() !== "");
}

export function realSupervisors(supervisors: KosherSupervisor[] | null | undefined): KosherSupervisor[] {
  return (supervisors ?? []).filter(
    (s) => !!s && (!!s.name?.trim() || !!s.contact_info?.trim() || !!s.authority?.trim())
  );
}

export function realCertificates(certificates: KosherCertificate[] | null | undefined): KosherCertificate[] {
  return (certificates ?? []).filter((c) => !!c && (!!c.certificate || !!c.expiration_date));
}

export type CertificateStatus = "valid" | "expiring" | "expired" | "undated";

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

/** The calendar date of `date` in Israel as `YYYY-MM-DD` (not UTC, which can be the previous day). */
export function toIsraelIsoDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Today's calendar date in Israel as `YYYY-MM-DD` — identical on the server and in the browser. */
export function israelToday(now: Date = new Date()): string {
  return toIsraelIsoDate(now);
}

/** Parses an ISO `YYYY-MM-DD` date only. Anything else is treated as unknown rather than guessed. */
function isoDayNumber(value: string): number | null {
  const m = ISO_DATE.exec(value.trim());
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(t) ? null : Math.round(t / DAY_MS);
}

/**
 * A certificate is valid through the end of its expiration date (Israel time).
 * `expiring` = still valid but expires within 30 days. Unreadable dates are `undated`.
 * Pass `today` (from `israelToday()`) to get identical results on the server and the client.
 */
export function certificateStatus(cert: KosherCertificate, today: string = israelToday()): CertificateStatus {
  if (!cert.expiration_date) return "undated";
  const exp = isoDayNumber(cert.expiration_date);
  const now = isoDayNumber(today);
  if (exp === null || now === null) return "undated";
  if (exp < now) return "expired";
  if (exp - now < 30) return "expiring";
  return "valid";
}

/** Formats an ISO date in Hebrew; returns the raw value unchanged when it is not an ISO date. */
export function formatHebrewDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const m = ISO_DATE.exec(value.trim());
  if (!m) return value;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
  return date.toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export const CERTIFICATE_STATUS_LABEL: Record<CertificateStatus, string> = {
  valid: "בתוקף",
  expiring: "בתוקף · עומד לפוג",
  expired: "פג תוקף",
  undated: "תוקף לא ידוע",
};

export function formatAddress(location: {
  address?: string | null;
  street_number?: number | string | null;
  city?: string | null;
}): string {
  const street = [location.address?.trim(), location.street_number || null].filter(Boolean).join(" ");
  return [street, location.city?.trim()].filter(Boolean).join(", ");
}

export function isEmail(value: string): boolean {
  return value.includes("@");
}

/**
 * Builds a `tel:` link from the first phone number found in free-text contact info
 * (e.g. "03-1234567 שלוחה 2" → "tel:031234567"). Returns null when there is no plausible number.
 */
export function telHref(value: string): string | null {
  const match = /\+?\d[\d\s-]{6,}\d/.exec(value);
  return match ? `tel:${match[0].replace(/[\s-]/g, "")}` : null;
}

/** Valid, non-zero coordinates (the API stores 0,0 when geocoding failed). */
export function hasRealCoordinates(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat !== 0 &&
    lng !== 0
  );
}

/** Hebrew count phrase with a proper singular, e.g. (1, "מקום אחד", "מקומות") → "מקום אחד". */
export function countLabel(n: number, one: string, many: string): string {
  return n === 1 ? one : `${n.toLocaleString("he-IL")} ${many}`;
}
