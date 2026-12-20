"use client";
import React from "react";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Calendar, CalendarClock, FileX2 } from "lucide-react";
import { KosherCertificate } from "@/types";
import KosherCertificateViewer from "./Kosher-certificate-viewer";
import {
  realCertificates,
  CERTIFICATE_STATUS_LABEL,
  type CertificateStatus,
  certificateStatus,
  formatHebrewDate,
} from "@/lib/kosher";
import { cn } from "@/lib/utils";

type KosherCertificatesListProps = {
  certificates: KosherCertificate[];
};

const STATUS_VARIANT: Record<CertificateStatus, "valid" | "expired" | "notice" | "secondary"> = {
  valid: "valid",
  expiring: "notice",
  expired: "expired",
  undated: "secondary",
};

const KosherCertificatesList: React.FC<KosherCertificatesListProps> = ({ certificates: allCertificates }) => {
  // The API sends an all-null placeholder record when there are no certificates.
  const certificates = realCertificates(allCertificates);
  if (certificates.length === 0) {
    return (
      <div className="flex items-start gap-3 rounded-lg bg-sunken/60 p-4">
        <FileX2 className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden />
        <p className="text-sm leading-relaxed text-ink-2">עדיין לא הועלו תעודות כשרות לעסק זה.</p>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {certificates.map((certificate, index) => {
        const status = certificateStatus(certificate);
        const date = formatHebrewDate(certificate.expiration_date);

        return (
          <li
            key={certificate.id ?? index}
            className={cn(
              "flex flex-col rounded-lg border p-4",
              status === "expired" ? "border-expired/25 bg-expired-tint/40" : "border-line bg-paper/60"
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-ink">תעודת כשרות</p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-ink-2">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden />
                  <span>{status === "expired" ? "פגה ב־" : status === "undated" || !date ? "תאריך תוקף:" : "בתוקף עד"}</span>
                  <span className="font-medium text-ink">{date ?? "לא צוין תאריך"}</span>
                </p>
              </div>
              <Badge variant={STATUS_VARIANT[status]} className="h-6 shrink-0">
                {status === "expired" ? (
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                ) : (
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                )}
                {CERTIFICATE_STATUS_LABEL[status]}
              </Badge>
            </div>

            {certificate.certificate && (
              <div className="mt-4">
                <KosherCertificateViewer certificateUrl={certificate.certificate} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default KosherCertificatesList;
