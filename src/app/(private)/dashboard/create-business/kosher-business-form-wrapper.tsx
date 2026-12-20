"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

const KosherBusinessForm = dynamic(() => import("./kosher-business-form").then((mod) => mod.KosherBusinessForm), {
  loading: () => (
    <div
      role="status"
      className="flex min-h-[400px] flex-col items-center justify-center gap-3 rounded-xl border border-line bg-surface"
    >
      <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
      <span className="text-sm text-ink-3">טוען את הטופס…</span>
    </div>
  ),
  ssr: false, // Disable server-side rendering
});

export function KosherBusinessFormWrapper() {
  return <KosherBusinessForm />;
}
