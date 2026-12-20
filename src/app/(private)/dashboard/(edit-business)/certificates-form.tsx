"use client";
import type React from "react";
import { useId, useState } from "react";
import type { UserOwnedBusinessResponse } from "@/types";
import { FileText, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileUploader } from "@/components/file-uploader";
import { FileUploaderType, FolderType, StorageProvider, type FileUploadResponse } from "@/types/file-upload";
import { addBusinessCertificate, deleteBusinessCertificate } from "@/app/actions/dashboardAction";
import KosherCertificateViewer from "@/components/Kosher-certificate-viewer";
import { deleteFile } from "@/app/actions/uploadsAction";
import {
  CERTIFICATE_STATUS_LABEL,
  certificateStatus,
  formatHebrewDate,
  type CertificateStatus,
} from "@/lib/kosher";

const STATUS_BADGE: Record<CertificateStatus, NonNullable<BadgeProps["variant"]>> = {
  valid: "valid",
  expiring: "notice",
  expired: "expired",
  undated: "secondary",
};

type CertificatesFormProps = {
  business: UserOwnedBusinessResponse;
  onClose: (refreshData?: boolean, message?: string) => void;
};

type Certificate = {
  id: string;
  certificate: string;
  expiration_date: string;
};

export default function CertificatesForm({ business, onClose }: CertificatesFormProps) {
  const [certificates, setCertificates] = useState<Certificate[]>([...business.certificates]);
  const [isAdding, setIsAdding] = useState(false);
  const [newCertificate, setNewCertificate] = useState<Omit<Certificate, "id">>({
    certificate: "",
    expiration_date: "",
  });
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [uploadedInfo, setUploadedInfo] = useState<FileUploadResponse | null>(null);
  const [loadingStates, setLoadingStates] = useState<{
    adding: boolean;
    deleting: string | null;
  }>({
    adding: false,
    deleting: null,
  });
  const [error, setError] = useState<string | null>(null);
  const fieldId = useId();

  const handleRemoveCertificate = async (id: string) => {
    try {
      setLoadingStates((prev) => ({ ...prev, deleting: id }));
      setError(null);

      await deleteBusinessCertificate({
        business_id: business.business_id,
        certificate_id: id,
      });

      setCertificates(certificates.filter((cert) => cert.id !== id));
    } catch (err) {
      console.error("Failed to delete certificate:", err);
      setError(err instanceof Error ? err.message : "שגיאה במחיקת תעודה");
    } finally {
      setLoadingStates((prev) => ({ ...prev, deleting: null }));
    }
  };

  const handleCertificateFileChange = (file: File | null, uploadResponse?: FileUploadResponse) => {
    setCertificateFile(file);

    if (uploadResponse) {
      setUploadedInfo(uploadResponse);
      setNewCertificate((prev) => ({
        ...prev,
        certificate: uploadResponse.web_view_link,
      }));
    } else if (file === null) {
      setUploadedInfo(null);
      setNewCertificate((prev) => ({
        ...prev,
        certificate: "",
      }));
    }
  };

  const deleteUploadedCertificate = async () => {
    if (uploadedInfo?.id) {
      try {
        await deleteFile(uploadedInfo.id, FolderType.CERTIFICATES);
      } catch (err) {
        console.error("Failed to delete uploaded file:", err);
      }
    }
  };

  const handleAddCertificate = async () => {
    if (!newCertificate.certificate || !newCertificate.expiration_date) {
      setError("יש למלא את כל השדות");
      return;
    }

    try {
      setLoadingStates((prev) => ({ ...prev, adding: true }));
      setError(null);

      const response = await addBusinessCertificate({
        business_id: business.business_id,
        certificate: newCertificate,
      });

      if (!response.id) {
        throw new Error("Failed to get certificate ID from response");
      }

      const addedCertificate = { ...newCertificate, id: response.id };
      setCertificates([...certificates, addedCertificate]);
      setNewCertificate({ certificate: "", expiration_date: "" });
      setCertificateFile(null);
      setUploadedInfo(null);
      setIsAdding(false);
    } catch (err) {
      console.error("Failed to add certificate:", err);
      setError(err instanceof Error ? err.message : "שגיאה בהוספת תעודה");
    } finally {
      setLoadingStates((prev) => ({ ...prev, adding: false }));
    }
  };

  const handleCancelAdd = () => {
    deleteUploadedCertificate();
    setIsAdding(false);
    setCertificateFile(null);
    setUploadedInfo(null);
    setNewCertificate({ certificate: "", expiration_date: "" });
    setError(null);
  };

  return (
    <div className="space-y-6 text-ink" dir="rtl">
      <section className="space-y-4" aria-labelledby={`${fieldId}-heading`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 id={`${fieldId}-heading`} className="text-sm font-semibold text-ink">
              תעודות כשרות
            </h3>
            <p className="text-xs text-ink-3">תעודות הכשרות של העסק ותאריכי התוקף שלהן</p>
          </div>
          {!isAdding && (
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAdding(true)}>
              <Plus aria-hidden /> הוספת תעודה
            </Button>
          )}
        </div>

        {isAdding && (
          <div
            className="space-y-5 rounded-lg border border-line-strong bg-paper/50 p-4"
            role="group"
            aria-label="הוספת תעודת כשרות"
          >
            <FileUploader
              label="תעודת כשרות"
              value={certificateFile}
              onChange={handleCertificateFileChange}
              uploaderType={FileUploaderType.IMAGE}
              folderType={FolderType.CERTIFICATES}
              direction="rtl"
              uploadedInfo={uploadedInfo}
            />

            <div className="space-y-2">
              <Label htmlFor={`${fieldId}-expiration`} className="text-ink">
                תאריך תפוגה
              </Label>
              <Input
                id={`${fieldId}-expiration`}
                type="date"
                dir="ltr"
                className="text-end"
                value={newCertificate.expiration_date}
                onChange={(e) => setNewCertificate({ ...newCertificate, expiration_date: e.target.value })}
              />
              <p className="text-xs text-ink-3">התאריך האחרון שבו התעודה בתוקף</p>
            </div>
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancelAdd}
                disabled={loadingStates.adding}
              >
                ביטול
              </Button>
              <Button type="button" size="sm" onClick={handleAddCertificate} disabled={loadingStates.adding}>
                {loadingStates.adding ? (
                  <>
                    <Loader2 className="animate-spin" aria-hidden />
                    <span>מוסיף...</span>
                  </>
                ) : (
                  "הוספה"
                )}
              </Button>
            </div>
          </div>
        )}

        {certificates.length === 0 && !isAdding && (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-8 text-center">
            <FileText className="h-5 w-5 text-ink-3" aria-hidden />
            <p className="text-sm text-ink-3">עדיין לא הועלו תעודות כשרות</p>
          </div>
        )}

        {certificates.length > 0 && (
        <ul className="space-y-3">
          {certificates.map((certificate) => {
            const status = certificateStatus(certificate);
            const expirationLabel = formatHebrewDate(certificate.expiration_date) ?? certificate.expiration_date;
            return (
              <li
                key={certificate.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-line bg-paper/50 p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-3">
                    <FileText className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-medium text-ink">תעודת כשרות</h4>
                      <Badge variant={STATUS_BADGE[status]} className="rounded-full">
                        {CERTIFICATE_STATUS_LABEL[status]}
                      </Badge>
                    </div>
                    <p className="text-sm text-ink-2">
                      {status === "expired" ? "פגה ב־" : status === "undated" ? "תאריך תוקף: " : "בתוקף עד "}
                      {expirationLabel ?? "לא צוין תאריך"}
                    </p>
                    <KosherCertificateViewer certificateUrl={certificate.certificate} variant="link" />
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-ink-3 hover:bg-expired-tint hover:text-expired"
                  onClick={() => handleRemoveCertificate(certificate.id)}
                  disabled={loadingStates.deleting === certificate.id || isAdding}
                  aria-label={expirationLabel ? `מחיקת תעודת הכשרות (תאריך תוקף ${expirationLabel})` : "מחיקת תעודת הכשרות"}
                >
                  {loadingStates.deleting === certificate.id ? (
                    <Loader2 className="animate-spin" aria-hidden />
                  ) : (
                    <Trash2 aria-hidden />
                  )}
                </Button>
              </li>
            );
          })}
        </ul>
        )}
      </section>

      {error && (
        <div className="rounded-lg bg-expired-tint px-3 py-2.5 text-sm text-expired" role="alert">
          {error}
        </div>
      )}

      <div className="dialog-actions flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => onClose(true)}
          disabled={Object.values(loadingStates).some(Boolean) || isAdding}
        >
          סגירה
        </Button>
      </div>
    </div>
  );
}
