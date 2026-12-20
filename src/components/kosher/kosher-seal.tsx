"use client";
import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type SealSize = "sm" | "md" | "lg" | "xl";

const SIZES: Record<SealSize, { box: string; px: number; text: string }> = {
  sm: { box: "h-9 w-9 rounded-md", px: 36, text: "text-[10px]" },
  md: { box: "h-14 w-14 rounded-lg", px: 56, text: "text-xs" },
  lg: { box: "h-16 w-16 rounded-lg", px: 64, text: "text-xs" },
  xl: { box: "h-20 w-20 rounded-xl", px: 80, text: "text-sm" },
};

/**
 * Displays a kashrut authority's official logo (as supplied by the business data).
 * When no logo exists, shows the authority's name in a stamp-like frame — never a
 * substitute or invented logo.
 */
export function KosherSeal({
  name,
  iconUrl,
  size = "md",
  className,
  decorative = false,
}: {
  name: string;
  iconUrl?: string | null;
  size?: SealSize;
  className?: string;
  /** When the authority name is already printed next to the seal, hide it from screen readers. */
  decorative?: boolean;
}) {
  const s = SIZES[size];
  const [failed, setFailed] = useState(false);
  const showIcon = !!iconUrl && !failed;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden border bg-white",
        showIcon ? "border-line p-1" : "border-dashed border-gold/60 bg-gold-tint/60 p-1",
        s.box,
        className
      )}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : `כשרות: ${name}`}
    >
      {showIcon ? (
        <Image
          src={iconUrl as string}
          onError={() => setFailed(true)}
          alt={decorative ? "" : `סמל הכשרות של ${name}`}
          width={s.px * 2}
          height={s.px * 2}
          sizes={`${s.px}px`}
          className="h-full w-full object-contain"
        />
      ) : (
        <span
          className={cn(
            "line-clamp-3 text-center font-display font-semibold leading-[1.1] text-gold-ink",
            s.text
          )}
        >
          {name}
        </span>
      )}
    </span>
  );
}
