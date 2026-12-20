import { Skeleton } from "@/components/ui/skeleton";

export default function BusinessLoading() {
  return (
    <div role="status" aria-busy="true" aria-label="טוען את פרטי המקום">
      <div className="border-b border-line bg-surface">
        <div className="container pb-8 pt-5 md:pb-10 md:pt-6">
          <Skeleton className="mb-6 h-5 w-48" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-3 h-11 w-3/4 max-w-md md:h-14" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
          <Skeleton className="mt-4 h-4 w-60" />
        </div>
      </div>
      <div className="container py-8 md:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
          <div className="space-y-6 lg:order-2">
            <div className="rounded-xl border border-line bg-surface p-5">
              <Skeleton className="h-6 w-24" />
              <div className="mt-5 flex items-center gap-4">
                <Skeleton className="h-16 w-16 rounded-lg" />
                <Skeleton className="h-6 w-32" />
              </div>
              <Skeleton className="mt-6 h-16 w-full rounded-lg" />
            </div>
            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
          </div>
          <div className="space-y-4 lg:order-1">
            <Skeleton className="h-7 w-40" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
