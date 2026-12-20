import React from "react";
import { SealMark } from "@/components/brand/logo";

export default function LoadingPage() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-4" role="status" aria-label="טוען">
      <SealMark className="h-14 w-14 animate-pulse" />
      <span className="text-sm text-ink-3">טוען…</span>
    </div>
  );
}
