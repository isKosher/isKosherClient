"use client";
import type React from "react";
import { useId, useState } from "react";
import type { UserOwnedBusinessResponse } from "@/types";
import { ImageIcon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileUploader } from "@/components/file-uploader";
import { FileUploaderType, FolderType, StorageProvider, type FileUploadResponse } from "@/types/file-upload";
import { createBusinessPhoto, deleteBusinessPhoto } from "@/app/actions/dashboardAction";
import { deleteFile } from "@/app/actions/uploadsAction";
import { extractFilename, isUnsplashImageUrl } from "@/utils/upload-utils";

type PhotosFormProps = {
  business: UserOwnedBusinessResponse;
  onClose: (refreshData?: boolean, message?: string) => void;
};

type Photo = {
  id: string;
  url: string;
  photo_info: string | null;
};

export default function PhotosForm({ business, onClose }: PhotosFormProps) {
  const [photos, setPhotos] = useState<Photo[]>([...business.business_photos]);
  const [isAdding, setIsAdding] = useState(false);
  const [newPhoto, setNewPhoto] = useState<Omit<Photo, "id">>({
    url: "",
    photo_info: "",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploadedInfo, setUploadedInfo] = useState<FileUploadResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fieldId = useId();

  const handleRemovePhoto = async (photo: Photo) => {
    try {
      setIsLoading(true);
      setError(null);
      const fileId = extractFilename(photo.url);
      if (fileId && !isUnsplashImageUrl(photo.url)) {
        await deleteFile(fileId, FolderType.BUSINESS_PHOTOS, StorageProvider.SUPABASE);
      }
      await deleteBusinessPhoto(photo.id);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    } catch (err) {
      setError("שגיאה במחיקת התמונה");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhotoFileChange = (file: File | null, uploadResponse?: FileUploadResponse) => {
    setPhotoFile(file);

    if (uploadResponse) {
      setUploadedInfo(uploadResponse);
      setNewPhoto((prevPhoto) => ({
        ...prevPhoto,
        url: uploadResponse.web_view_link,
      }));
    } else if (file === null) {
      setUploadedInfo(null);
      setNewPhoto((prevPhoto) => ({
        ...prevPhoto,
        url: "",
      }));
    }
  };

  const handleAddPhoto = async () => {
    if (!newPhoto.url) {
      setError("נא להעלות תמונה");
      return;
    }
    try {
      setIsLoading(true);
      setError(null);

      const createdPhoto = await createBusinessPhoto({
        business_id: business.business_id,
        photo: {
          url: newPhoto.url,
          photo_info: newPhoto.photo_info || undefined,
        },
      });

      if (!createdPhoto.id) {
        throw new Error("Photo creation failed: missing id");
      }
      setPhotos((prev) => [
        ...prev,
        {
          id: String(createdPhoto.id),
          url: createdPhoto.url,
          photo_info: createdPhoto.photo_info ?? null,
        },
      ]);
      setNewPhoto({ url: "", photo_info: "" });
      setPhotoFile(null);
      setUploadedInfo(null);
      setIsAdding(false);
    } catch (err) {
      setError("שגיאה בהוספת התמונה");
    } finally {
      setIsLoading(false);
    }
  };

  const deleteUploadedPhoto = async () => {
    if (uploadedInfo?.id) {
      try {
        await deleteFile(uploadedInfo.id, FolderType.BUSINESS_PHOTOS, StorageProvider.SUPABASE);
      } catch (err) {
        console.error("Failed to delete uploaded file:", err);
      }
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onClose(true, "התמונות עודכנו בהצלחה");
      }}
      className="space-y-6 text-ink"
      dir="rtl"
    >
      <section className="space-y-4" aria-labelledby={`${fieldId}-heading`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 id={`${fieldId}-heading`} className="text-sm font-semibold text-ink">
              תמונות העסק
            </h3>
            <p className="text-xs text-ink-3">תמונות של המקום, האוכל והאווירה</p>
          </div>
          {!isAdding && (
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAdding(true)}>
              <Plus aria-hidden /> הוספת תמונה
            </Button>
          )}
        </div>

        {isAdding && (
          <div
            className="space-y-5 rounded-lg border border-line-strong bg-paper/50 p-4"
            role="group"
            aria-label="הוספת תמונה"
          >
            <FileUploader
              label="תמונת עסק"
              value={photoFile}
              onChange={handlePhotoFileChange}
              uploaderType={FileUploaderType.IMAGE}
              folderType={FolderType.BUSINESS_PHOTOS}
              maxSizeMB={5}
              direction="rtl"
              uploadedInfo={uploadedInfo}
              provider={StorageProvider.SUPABASE}
            />

            <div className="space-y-2">
              <Label htmlFor={`${fieldId}-photo-info`} className="text-ink">
                תיאור התמונה
              </Label>
              <Textarea
                id={`${fieldId}-photo-info`}
                placeholder="הזן תיאור לתמונה"
                value={newPhoto.photo_info || ""}
                onChange={(e) => setNewPhoto({ ...newPhoto, photo_info: e.target.value })}
              />
              <p className="text-xs text-ink-3">משמש גם כטקסט חלופי לקוראי מסך</p>
            </div>
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  deleteUploadedPhoto();
                  setIsAdding(false);
                  setPhotoFile(null);
                  setUploadedInfo(null);
                  setNewPhoto({ url: "", photo_info: "" });
                }}
              >
                ביטול
              </Button>
              <Button type="button" size="sm" onClick={handleAddPhoto} disabled={isLoading}>
                הוספה
              </Button>
            </div>
          </div>
        )}

        {photos.length === 0 && !isAdding && (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-8 text-center">
            <ImageIcon className="h-5 w-5 text-ink-3" aria-hidden />
            <p className="text-sm text-ink-3">עדיין לא הועלו תמונות</p>
          </div>
        )}

        {photos.length > 0 && (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo.id} className="overflow-hidden rounded-lg border border-line bg-paper/50">
              <div className="relative aspect-square bg-sunken">
                <img
                  src={photo.url || "/placeholder.svg"}
                  alt={photo.photo_info || "תמונת עסק"}
                  className="h-full w-full object-cover"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="absolute end-2 top-2 rounded-full border-line shadow-float hover:border-destructive hover:text-destructive"
                  onClick={() => handleRemovePhoto(photo)}
                  disabled={isLoading}
                  aria-label={photo.photo_info ? `מחיקת התמונה: ${photo.photo_info}` : "מחיקת התמונה"}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              {photo.photo_info && (
                <p className="truncate border-t border-line px-3 py-2.5 text-sm text-ink-2">{photo.photo_info}</p>
              )}
            </li>
          ))}
        </ul>
        )}
      </section>

      <div className="dialog-actions space-y-3">
        {error && (
          <div className="rounded-lg bg-expired-tint px-3 py-2.5 text-sm text-expired" role="alert">
            {error}
          </div>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="submit" className="sm:min-w-28" disabled={isLoading || isAdding}>
            שמירה
          </Button>
        </div>
      </div>
    </form>
  );
}
