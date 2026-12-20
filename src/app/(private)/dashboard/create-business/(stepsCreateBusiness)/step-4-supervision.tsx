"use client";

import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { type FormData, isDateValid } from "@/lib/schemaCreateBusiness";
import { useState, useEffect } from "react";
import { FileUploader } from "@/components/file-uploader";
import { FileUploaderType, type FileUploadResponse, FolderType } from "@/types/file-upload";
import { DatePicker } from "@/components/date-picker";

export function Step4Supervision() {
  const { control, watch, setValue } = useFormContext<FormData>();
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [uploadedInfo, setUploadedInfo] = useState<FileUploadResponse | null>(null);

  // Watch for certificate URL and metadata to restore state when navigating back
  const certificateUrl = watch("kosher_certificate.certificate");
  const certificateMetadata = watch("kosher_certificate.file_id");

  // Effect to restore file info when navigating back to this step
  useEffect(() => {
    if (certificateMetadata && !certificateFile) {
      try {
        setUploadedInfo({
          id: certificateMetadata,
          web_view_link: certificateUrl,
          fileName: "",
          fileType: "",
          fileSize: 0,
        });
      } catch (error) {
        console.error("Failed to parse certificate file ID:", error);
      }
    }
  }, [certificateMetadata, certificateUrl, certificateFile]);

  const handleCertificateChange = (file: File | null, uploadResponse?: FileUploadResponse) => {
    setCertificateFile(file);

    if (uploadResponse) {
      setUploadedInfo(uploadResponse);
      setValue("kosher_certificate.certificate", uploadResponse.web_view_link, { shouldValidate: true });
      setValue("kosher_certificate.file_id", uploadResponse.id);
    } else if (file === null) {
      setValue("kosher_certificate.certificate", "", { shouldValidate: true });
      setValue("kosher_certificate.file_id", "");
      setUploadedInfo(null);
    }
  };

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h2 className="font-display text-xl font-semibold text-ink md:text-2xl">פיקוח וכשרות</h2>
        <p className="text-sm text-ink-3">פרטי המשגיח ותעודת הכשרות של העסק.</p>
      </header>

      {/* Supervisor */}
      <section aria-labelledby="supervisor-heading" className="space-y-5">
        <h3 id="supervisor-heading" className="text-sm font-semibold text-ink">
          המשגיח
        </h3>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <FormField
            control={control}
            name="supervisor.name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>שם המשגיח</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="supervisor.contact_info"
            render={({ field }) => (
              <FormItem>
                <FormLabel>פרטי התקשרות</FormLabel>
                <FormControl>
                  <Input type="text" {...field} />
                </FormControl>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={control}
          name="supervisor.authority"
          render={({ field }) => (
            <FormItem>
              <FormLabel>רשות הפיקוח</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )}
        />
      </section>

      {/* Certificate */}
      <section aria-labelledby="certificate-heading" className="space-y-5 border-t border-line pt-6">
        <h3 id="certificate-heading" className="text-sm font-semibold text-ink">
          תעודת הכשרות
        </h3>

        <div className="rounded-xl border border-line bg-paper p-4 sm:p-5">
          <FormField
            control={control}
            name="kosher_certificate.certificate"
            render={({ fieldState }) => (
              <>
                <FileUploader
                  label="אישור כשרות"
                  value={certificateFile}
                  uploaderType={FileUploaderType.IMAGE}
                  onChange={handleCertificateChange}
                  folderType={FolderType.CERTIFICATES}
                  className="w-full"
                  // Pass the uploadedInfo to the FileUploader so it can show the preview
                  // and properly handle deletion of existing file
                  uploadedInfo={uploadedInfo}
                />
                {fieldState.error?.message && (
                  <p className="mt-2 text-xs font-medium text-destructive">{fieldState.error.message}</p>
                )}
              </>
            )}
          />
        </div>

        {/* Expiration date */}
        <FormField
          control={control}
          name="kosher_certificate.expiration_date"
          render={({ field }) => (
            <FormItem className="flex flex-col md:max-w-sm">
              <FormLabel>תאריך תפוגת תעודה</FormLabel>
              <FormControl>
                <DatePicker
                  value={field.value}
                  onChange={field.onChange}
                  disabled={(date) => !isDateValid(date)}
                  placeholder="בחר תאריך תפוגה"
                  variant="modern"
                  dir="rtl"
                  showIcons={true}
                />
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )}
        />
      </section>
    </div>
  );
}
