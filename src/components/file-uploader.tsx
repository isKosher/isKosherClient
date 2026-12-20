"use client";

import { useState, useRef, useEffect, useId } from "react";
import type React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Upload, X, FileIcon, ImageIcon, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { uploadFile, deleteFile } from "@/app/actions/uploadsAction";
import { UPLOAD_COOLDOWN, UPLOAD_DELAY } from "@/lib/constants";
import { FileUploaderProps, FileUploaderType, StorageProvider } from "@/types/file-upload";
import { generateFileMessages } from "@/data/file-uploader-data";
import { compressImage, getAcceptValue, isValidFileType } from "@/utils/upload-utils";

export function FileUploader({
  label,
  value,
  onChange,
  accept,
  maxSizeMB = 10,
  className,
  autoUpload = true,
  folderType,
  uploaderType = FileUploaderType.ANY,
  direction = "rtl",
  uploadedInfo = null,
  provider = StorageProvider.GOOGLE_DRIVE,
}: FileUploaderProps) {
  // State variables
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [fileInfo, setFileInfo] = useState(uploadedInfo);
  const [lastUploadTime, setLastUploadTime] = useState<number>(0);
  const [uploadTimeout, setUploadTimeout] = useState<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const hintId = `${baseId}-hint`;

  // Generate messages based on language and type
  const messages = generateFileMessages(uploaderType, maxSizeMB, direction);

  // Effect to initialize preview from uploadedInfo
  useEffect(() => {
    if (uploadedInfo && uploadedInfo.web_view_link && !preview) {
      if (uploaderType === FileUploaderType.IMAGE) {
        setPreview(uploadedInfo.web_view_link);
      } else {
        setPreview("document-preview");
      }
      setFileInfo(uploadedInfo);
    }
  }, [uploadedInfo, preview, uploaderType]);

  // Cleanup function for timeouts and object URLs
  useEffect(() => {
    return () => {
      if (uploadTimeout) {
        clearTimeout(uploadTimeout);
      }
      if (preview && preview !== "document-preview" && !preview.startsWith("http")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [uploadTimeout, preview]);

  const getFileIcon = () => {
    if (value?.type?.startsWith("image/")) {
      return <ImageIcon className="h-10 w-10 text-ink-3" aria-hidden="true" />;
    }
    return <FileIcon className="h-10 w-10 text-ink-3" aria-hidden="true" />;
  };

  const handleFileChange = async (file: File | null) => {
    if (uploadTimeout) {
      clearTimeout(uploadTimeout);
      setUploadTimeout(null);
    }
    setError(null);

    if (!file) {
      setPreview(null);
      return;
    }

    if (!isValidFileType(file, uploaderType)) {
      setError(messages.invalidFileType);
      return;
    }

    const now = Date.now();
    if (now - lastUploadTime < UPLOAD_COOLDOWN) {
      setError(messages.waitBeforeNextUpload(Math.ceil((UPLOAD_COOLDOWN - (now - lastUploadTime)) / 1000)));
      return;
    }

    if (fileInfo && !isDeleting) {
      setError(messages.deleteExistingFirst);
      return;
    }

    let processedFile = file;

    // Check if file is too large and is an image - compress if needed
    if (file.size > maxSizeMB * 1024 * 1024 && file.type.startsWith("image/")) {
      try {
        setIsCompressing(true);
        processedFile = await compressImage(file, maxSizeMB);
      } catch (compressionError) {
        console.error("❌ Compression error:", compressionError);
        setError(messages.uploadError);
        setIsCompressing(false);
        return;
      } finally {
        setIsCompressing(false);
      }
    } else if (file.size > maxSizeMB * 1024 * 1024) {
      // Non-image files that are too large
      console.error(`❌ File too large (non-image):`, {
        fileName: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(2)}MB`,
        maxAllowed: `${maxSizeMB}MB`,
        type: file.type,
      });
      setError(messages.fileTooLarge);
      return;
    } else {
      console.log(`✅ File size OK:`, {
        fileName: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(2)}MB`,
        maxAllowed: `${maxSizeMB}MB`,
        type: file.type,
      });
    }

    // Create preview
    if (processedFile.type.startsWith("image/")) {
      const fileUrl = URL.createObjectURL(processedFile);
      setPreview(fileUrl);
    } else {
      setPreview("document-preview");
    }

    if (autoUpload) {
      const timeout = setTimeout(() => {
        setLastUploadTime(Date.now());
        handleUpload(processedFile);
      }, UPLOAD_DELAY);
      setUploadTimeout(timeout);
    } else {
      onChange(processedFile);
    }
  };

  // Upload file to server, now with provider
  const handleUpload = async (file: File) => {
    try {
      setIsUploading(true);
      const uploadResult = await uploadFile(file, folderType, provider);
      setFileInfo(uploadResult);
      onChange(file, uploadResult);
    } catch (error) {
      console.error("Upload error:", error);
      setError(messages.uploadError);
      setPreview(null);
    } finally {
      setIsUploading(false);
    }
  };

  // Delete file from server, now with provider
  const deleteFileFromServer = async (fileId: string) => {
    if (!fileId) return false;
    try {
      setIsDeleting(true);
      await deleteFile(fileId, folderType, provider);
      return true;
    } catch (error) {
      console.error("Delete error:", error);
      setError(messages.deleteError);
      return false;
    } finally {
      setIsDeleting(false);
    }
  };

  // Event handlers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    handleFileChange(file);
  };

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (isBusy) {
      return;
    }
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleRemove = async () => {
    if (isDeleting || isUploading || isCompressing) {
      return;
    }
    if (uploadTimeout) {
      clearTimeout(uploadTimeout);
      setUploadTimeout(null);
    }
    if (fileInfo?.id) {
      const success = await deleteFileFromServer(fileInfo.id);
      if (!success) {
        return;
      }
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    if (preview && preview !== "document-preview" && !preview.startsWith("http")) {
      URL.revokeObjectURL(preview);
    }
    setPreview(null);
    setFileInfo(null);
    onChange(null);
  };

  const isBusy = isUploading || isDeleting || isCompressing;

  return (
    <div className={className} dir={direction}>
      <label id={labelId} className="text-sm font-medium leading-snug text-ink">
        {label}
      </label>
      <div className="mt-1.5 space-y-2">
        {!preview && (
          <div
            role="button"
            tabIndex={isBusy ? -1 : 0}
            aria-labelledby={labelId}
            aria-describedby={hintId}
            aria-disabled={isBusy}
            className={cn(
              "group rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              dragActive
                ? "border-primary bg-primary-tint/40"
                : "border-line-strong bg-paper hover:border-primary hover:bg-primary-tint/40",
              isBusy ? "cursor-not-allowed opacity-60" : "cursor-pointer"
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => {
              if (!isBusy) {
                inputRef.current?.click();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (!isBusy) {
                  inputRef.current?.click();
                }
              }
            }}
          >
            <div className="flex flex-col items-center justify-center gap-3">
              <span
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface text-primary transition-colors",
                  dragActive && "border-primary/30"
                )}
                aria-hidden="true"
              >
                <Upload className="h-5 w-5" />
              </span>
              <div className="text-sm text-ink-2">
                <span className="font-semibold text-primary underline-offset-4 group-hover:underline">
                  {messages.clickToUpload}
                </span>{" "}
                {messages.dragHere}
              </div>
              <p id={hintId} className="text-xs text-ink-3">
                {messages.fileTypes}
              </p>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept={getAcceptValue(uploaderType, accept)}
              onChange={handleInputChange}
              className="hidden"
              disabled={isBusy}
            />
          </div>
        )}
        {preview && (
          <div className="relative overflow-hidden rounded-xl border border-line bg-sunken">
            <div className="relative aspect-video">
              {preview === "document-preview" ? (
                <div className="flex h-full items-center justify-center bg-sunken">
                  <div className="px-4 text-center">
                    <div className="flex justify-center">{getFileIcon()}</div>
                    <p className="mt-2 break-all text-sm text-ink-2">{value?.name || "מסמך"}</p>
                  </div>
                </div>
              ) : (
                <Image src={preview} alt={label ? `תצוגה מקדימה: ${label}` : "תצוגה מקדימה של הקובץ"} fill className="object-contain" />
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="absolute end-2 top-2 h-9 w-9 rounded-full shadow-lift hover:border-expired/30 hover:bg-expired-tint hover:text-expired"
              onClick={handleRemove}
              disabled={isBusy}
              aria-label="הסרת הקובץ"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
            {isCompressing && (
              <div className="absolute inset-0 flex items-center justify-center bg-ink/35 p-4" role="status" aria-live="polite">
                <div className="flex w-full max-w-[14rem] flex-col gap-2.5 rounded-lg border border-line bg-surface px-4 py-3 shadow-float">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                    <span className="text-sm font-medium text-ink">מעבד תמונה...</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                    <div className="h-full w-full animate-pulse rounded-full bg-primary/70" />
                  </div>
                </div>
              </div>
            )}
            {isUploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-ink/35 p-4" role="status" aria-live="polite">
                <div className="flex w-full max-w-[14rem] flex-col gap-2.5 rounded-lg border border-line bg-surface px-4 py-3 shadow-float">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                    <span className="text-sm font-medium text-ink">{messages.uploading}</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                    <div className="h-full w-full animate-pulse rounded-full bg-primary" />
                  </div>
                </div>
              </div>
            )}
            {isDeleting && (
              <div className="absolute inset-0 flex items-center justify-center bg-ink/35 p-4" role="status" aria-live="polite">
                <div className="flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 shadow-float">
                  <Loader2 className="h-4 w-4 animate-spin text-expired" aria-hidden="true" />
                  <span className="text-sm font-medium text-ink">{messages.deleting}</span>
                </div>
              </div>
            )}
            {fileInfo && !isBusy && (
              <div className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-full bg-valid-tint px-2.5 py-1 text-xs font-medium text-valid shadow-lift">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {messages.uploadSuccess}
              </div>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}
        {fileInfo && <input type="hidden" name="uploadedFileId" value={fileInfo.id} />}
      </div>
    </div>
  );
}
