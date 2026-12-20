"use client";

import { ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { KosherBusinessFormWrapper } from "./kosher-business-form-wrapper";

export default function CreateBusinessPage() {
  return (
    <div className="pb-8 md:pb-12" dir="rtl">
      <section className="bg-primary text-primary-foreground [--ring:var(--gold-light)]">
        <div className="container max-w-3xl pb-16 pt-5 md:pb-20 md:pt-7">
          <Link
            href="/dashboard"
            className="-ms-1 inline-flex h-10 items-center gap-1 rounded-lg px-1 text-sm font-medium text-primary-foreground/80 transition-colors hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
            חזרה ללוח הבקרה
          </Link>
          <p className="mt-4 flex items-center gap-3 text-sm font-medium text-gold-light">
            <span className="h-px w-8 bg-gold-light/70" aria-hidden />
            אזור בעלי עסקים
          </p>
          <h1 className="mt-2 font-display text-[2rem] font-semibold leading-tight md:text-[2.6rem]">הוספת עסק חדש</h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-primary-foreground/80">
            חמישה שלבים קצרים: פרטים, מיקום, כשרות ופיקוח — ובסוף סקירה לפני השמירה.
          </p>
        </div>
      </section>

      <div className="container relative z-10 -mt-10 max-w-3xl md:-mt-12">
        <Suspense
          fallback={
            <div
              role="status"
              className="flex min-h-[400px] flex-col items-center justify-center gap-3 rounded-xl border border-line bg-surface"
            >
              <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
              <span className="text-sm text-ink-3">טוען את הטופס…</span>
            </div>
          }
        >
          <KosherBusinessFormWrapper />
        </Suspense>
      </div>
    </div>
  );
}
