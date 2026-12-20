import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SealMark } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <div className="container flex flex-col items-center py-24 text-center md:py-32">
      <SealMark className="mb-6 h-14 w-14 opacity-40 grayscale" />
      <p className="text-sm font-medium text-gold-ink">שגיאה 404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink md:text-4xl">העמוד לא נמצא</h1>
      <p className="mt-2 max-w-md text-ink-2">ייתכן שהקישור שגוי או שהעמוד הוסר. אפשר לחזור לחיפוש ולמצוא מקום כשר אחר.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">לחיפוש מסעדות</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/?tab=location">מקומות קרובים אליי</Link>
        </Button>
      </div>
    </div>
  );
}
