"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, CalendarClock, FileX2, Info, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import type { KosherCertificate, KosherSupervisor, KosherType } from "@/types";
import { Badge } from "@/components/ui/badge";
import KosherCertificateViewer from "@/components/Kosher-certificate-viewer";
import { KosherSeal } from "./kosher-seal";
import {
  CERTIFICATE_STATUS_LABEL,
  type CertificateStatus,
  certificateStatus,
  formatHebrewDate,
  isEmail,
  israelToday,
  realCertificates,
  realKosherTypes,
  realSupervisors,
  telHref,
} from "@/lib/kosher";
import { cn } from "@/lib/utils";

const STATUS_VARIANT: Record<CertificateStatus, "valid" | "expired" | "notice" | "secondary"> = {
  valid: "valid",
  expiring: "notice",
  expired: "expired",
  undated: "secondary",
};

/**
 * The kashrut summary for a business: authority, certificate status and supervisor.
 * Only data actually supplied by the business is shown; missing data is stated plainly.
 */
export default function KashrutPanel({
  kosherTypes,
  certificates,
  supervisors,
  today: initialToday,
  className,
}: {
  kosherTypes: KosherType[];
  certificates: KosherCertificate[];
  supervisors: KosherSupervisor[];
  /** Israel calendar date (YYYY-MM-DD) used for the first render, so server and client HTML match. */
  today?: string;
  className?: string;
}) {
  const [today, setToday] = useState(() => initialToday ?? israelToday());
  // The page may be served from cache: refresh "today" in the browser after hydration.
  useEffect(() => setToday(israelToday()), []);
  const types = realKosherTypes(kosherTypes);
  const certs = realCertificates(certificates);
  const sups = realSupervisors(supervisors);

  return (
    <section aria-labelledby="kashrut-title" className={cn("overflow-hidden rounded-xl border border-line bg-surface", className)}>
      <header className="flex items-center gap-2 border-b border-line px-5 py-4">
        <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
        <h2 id="kashrut-title" className="font-display text-xl font-semibold text-ink">
          הכשרות
        </h2>
      </header>

      {/* Authorities */}
      <div className="px-5 py-5">
        <h3 className="mb-3 text-xs font-medium text-ink-3">{types.length > 1 ? "גופי כשרות" : "גוף הכשרות"}</h3>
        {types.length > 0 ? (
          <ul className="space-y-3">
            {types.map((t, i) => (
              <li key={t.id ?? `${t.name}-${i}`} className="flex items-center gap-4">
                <KosherSeal name={t.name} iconUrl={t.kosher_icon_url} size="lg" decorative />
                <span className="font-display text-xl font-semibold leading-tight text-ink">{t.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">העסק לא ציין גוף כשרות.</p>
        )}
      </div>

      {/* Certificates */}
      <div className="border-t border-line px-5 py-5">
        <h3 className="mb-3 text-xs font-medium text-ink-3">{certs.length > 1 ? "תעודות כשרות" : "תעודת כשרות"}</h3>
        {certs.length > 0 ? (
          <ul className="space-y-3">
            {certs.map((cert, i) => {
              const status = certificateStatus(cert, today);
              const date = formatHebrewDate(cert.expiration_date);
              return (
                <li
                  key={cert.id ?? i}
                  className={cn(
                    "rounded-lg border p-3.5",
                    status === "expired" ? "border-expired/25 bg-expired-tint/40" : "border-line bg-paper/60"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={STATUS_VARIANT[status]} className="h-6 text-[13px]">
                      {status === "expired" ? (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                      )}
                      {CERTIFICATE_STATUS_LABEL[status]}
                    </Badge>
                    {date && (
                      <span className="text-sm text-ink-2">
                        {status === "expired" ? "פגה ב־" : status === "undated" ? "תאריך תוקף: " : "בתוקף עד "}
                        <span className="font-medium text-ink">{date}</span>
                      </span>
                    )}
                  </div>
                  {status === "expired" && (
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
                      התעודה שהועלתה לאתר פגה. ייתכן שהעסק חידש אותה — בקשו לראות את התעודה העדכנית במקום.
                    </p>
                  )}
                  {cert.certificate && (
                    <div className="mt-3">
                      <KosherCertificateViewer
                        certificateUrl={cert.certificate}
                        title={certs.length > 1 ? `תעודה ${i + 1}` : "תעודת כשרות"}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex items-start gap-3 rounded-lg bg-sunken/60 p-3.5">
            <FileX2 className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden />
            <p className="text-sm leading-relaxed text-ink-2">
              לא הועלתה לאתר תעודת כשרות לעסק זה. מומלץ לבקש לראות את התעודה במקום.
            </p>
          </div>
        )}
      </div>

      {/* Supervisors */}
      <div className="border-t border-line px-5 py-5">
        <h3 className="mb-3 text-xs font-medium text-ink-3">{sups.length > 1 ? "משגיחים" : "משגיח"}</h3>
        {sups.length > 0 ? (
          <ul className="space-y-3">
            {sups.map((s, i) => (
              <li key={s.id ?? i} className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary">
                  <UserRound className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{s.name || "משגיח"}</p>
                  {s.authority && <p className="truncate text-sm text-ink-3">{s.authority}</p>}
                </div>
                {s.contact_info && <SupervisorContact contact={s.contact_info} name={s.name} />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">פרטי המשגיח לא נמסרו.</p>
        )}
      </div>

      {/* Verification notice (kept from the original page) */}
      <div className="flex items-start gap-2.5 border-t border-gold/20 bg-gold-tint px-5 py-3.5 text-[13px] leading-relaxed text-gold-ink">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>יש לבדוק כי תעודת הכשרות בעסק מתאימה לזו שנמצאת באתר ושהיא בתוקף.</p>
      </div>
    </section>
  );
}

function SupervisorContact({ contact, name }: { contact: string; name?: string | null }) {
  const email = isEmail(contact);
  const href = email ? `mailto:${contact.trim()}` : telHref(contact);
  if (!href) {
    return (
      <span dir="auto" className="max-w-[45%] shrink-0 truncate text-sm text-ink-2">
        {contact}
      </span>
    );
  }
  return (
    <a
      href={href}
      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong px-3 text-sm font-medium text-ink transition-colors hover:border-ink-3"
    >
      {email ? <Mail className="h-4 w-4 text-primary" aria-hidden /> : <Phone className="h-4 w-4 text-primary" aria-hidden />}
      <span className="sr-only">{email ? "שליחת מייל" : "התקשרות"} למשגיח {name ?? ""}: </span>
      <span dir="ltr" className="ltr-nums hidden sm:inline">
        {contact}
      </span>
      <span className="sm:hidden" aria-hidden>
        {email ? "מייל" : "חיוג"}
      </span>
    </a>
  );
}
