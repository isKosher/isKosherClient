"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { GalleryImage } from "@/types";
import { cn } from "@/lib/utils";

interface SquareGalleryProps {
  images: GalleryImage[];
}

/** Photo mosaic (1 large + up to 2 small) with a lightbox. Renders nothing when there are no photos. */
export default function SquareGallery({ images }: SquareGalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (images.length === 0) return null;

  const shown = images.slice(0, 3);
  const extra = images.length - shown.length;

  const step = (delta: number) =>
    setOpenIndex((i) => (i === null ? i : (i + delta + images.length) % images.length));

  return (
    <>
      <div
        className={cn(
          "grid gap-2 overflow-hidden rounded-xl",
          shown.length === 1 && "grid-cols-1",
          shown.length === 2 && "grid-cols-2",
          shown.length === 3 && "grid-cols-3 grid-rows-2"
        )}
      >
        {shown.map((image, index) => (
          <button
            key={`${image.src}-${index}`}
            type="button"
            onClick={() => setOpenIndex(index)}
            className={cn(
              "group relative overflow-hidden bg-sunken",
              shown.length === 1 ? "aspect-[16/9]" : shown.length === 3 && index === 0 ? "col-span-2 row-span-2 aspect-[4/3]" : "aspect-[4/3]",
              shown.length === 3 && index > 0 && "aspect-auto"
            )}
            aria-label={`הגדלת תמונה ${index + 1} מתוך ${images.length}${image.alt ? `: ${image.alt}` : ""}`}
          >
            <Image
              src={image.src}
              alt={image.alt}
              fill
              sizes={index === 0 ? "(max-width: 768px) 100vw, 640px" : "(max-width: 768px) 50vw, 320px"}
              className="object-cover transition-transform duration-500 ease-out-soft group-hover:scale-[1.03]"
            />
            {index === shown.length - 1 && extra > 0 && (
              <span className="absolute inset-0 flex items-center justify-center bg-ink/50 text-lg font-semibold text-paper">
                +{extra}
              </span>
            )}
          </button>
        ))}
      </div>

      <Dialog open={openIndex !== null} onOpenChange={(o) => !o && setOpenIndex(null)}>
        <DialogContent className="max-h-[94dvh] max-w-[calc(100vw-1.5rem)] gap-3 overflow-y-auto p-3 sm:max-w-4xl" dir="rtl">
          <DialogTitle className="sr-only">תמונות</DialogTitle>
          <DialogDescription className="sr-only">
            {openIndex !== null ? `תמונה ${openIndex + 1} מתוך ${images.length}` : ""}
          </DialogDescription>
          {openIndex !== null && (
            <>
              <div className="relative aspect-[4/3] max-h-[72dvh] w-full overflow-hidden rounded-lg bg-sunken">
                <Image
                  src={images[openIndex].src}
                  alt={images[openIndex].alt}
                  fill
                  sizes="(max-width: 896px) 100vw, 896px"
                  className="object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-3 px-1">
                <p className="truncate text-sm text-ink-2">{images[openIndex].alt}</p>
                {images.length > 1 && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line hover:bg-sunken"
                      aria-label="התמונה הקודמת"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <span className="min-w-[3.5rem] text-center text-sm text-ink-3 ltr-nums" dir="ltr">
                      {openIndex + 1} / {images.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line hover:bg-sunken"
                      aria-label="התמונה הבאה"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
