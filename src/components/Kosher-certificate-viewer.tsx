"use client";

import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ExternalLink, FileText } from "lucide-react";
import Image from "next/image";

type KosherCertificateViewerProps = {
  certificateUrl: string;
  title?: string;
  description?: string;
  variant?: "button" | "link";
};

const KosherCertificateViewer = ({
  certificateUrl,
  title = "תעודת כשרות",
  description,
  variant = "button",
}: KosherCertificateViewerProps) => {
  const trigger =
    variant === "link" ? (
      <button
        type="button"
        className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        צפייה בתעודה
      </button>
    ) : (
      <Button variant="outline" size="sm" className="gap-1.5">
        <FileText aria-hidden />
        צפייה ב{title}
      </Button>
    );

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl" dir="rtl">
        <div className="pe-10">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="mt-1">
            {description ?? "התעודה כפי שהועלתה על ידי בעל העסק. יש לוודא שהיא תואמת לתעודה התלויה בעסק."}
          </DialogDescription>
        </div>
        <div className="relative w-full overflow-hidden rounded-lg border border-line bg-paper">
          <Image
            src={certificateUrl}
            alt={title}
            width={900}
            height={1270}
            sizes="(max-width: 768px) 100vw, 672px"
            className="h-auto w-full object-contain"
          />
        </div>
        <a
          href={certificateUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          <ExternalLink className="h-4 w-4" aria-hidden />
          פתיחה בגודל מלא
        </a>
      </DialogContent>
    </Dialog>
  );
};

export default KosherCertificateViewer;
