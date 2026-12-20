import { Skeleton } from "@/components/ui/skeleton";

export default function BusinessesAdminListSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">טוען את העסקים שלך…</span>
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-xl border border-line bg-surface p-4">
          <div className="mb-3 flex items-start justify-between gap-3">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
          <div className="mb-2 flex items-center gap-2">
            <Skeleton className="h-3.5 w-3.5 rounded-full" />
            <Skeleton className="h-3.5 w-20" />
          </div>
          <div className="mb-4 flex items-center gap-2">
            <Skeleton className="h-3.5 w-3.5 rounded-full" />
            <Skeleton className="h-3.5 w-44" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-5 w-20 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}
