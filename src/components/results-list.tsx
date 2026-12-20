import { AlertCircle, Loader2, RotateCcw } from "lucide-react";
import type { BusinessPreview } from "@/types";
import RestaurantCard, { RestaurantCardSkeleton } from "@/components/restaurantCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ResultsStatus = "idle" | "loading" | "ready" | "error";

interface ResultsListProps {
  results: BusinessPreview[];
  status: ResultsStatus;
  loadingMore: boolean;
  hasMore: boolean;
  loadMoreRef: (node?: Element | null) => void;
  /** "grid" = 1/2/3 columns; "list" = single column (next to a map). */
  layout?: "grid" | "list";
  activeId?: string | null;
  onActiveChange?: (id: string | null) => void;
  idleState?: React.ReactNode;
  emptyState?: React.ReactNode;
  onRetry?: () => void;
  /** Total number of matches when the API reports a reliable one (null for nearby searches). */
  total?: number | null;
  /** Loading the next page failed; show a retry control instead of loading more. */
  loadMoreError?: boolean;
  onRetryMore?: () => void;
}

export default function ResultsList({
  results,
  status,
  loadingMore,
  hasMore,
  loadMoreRef,
  layout = "grid",
  activeId,
  onActiveChange,
  idleState,
  emptyState,
  onRetry,
  total = null,
  loadMoreError = false,
  onRetryMore,
}: ResultsListProps) {
  const gridClass =
    layout === "grid" ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" : "grid grid-cols-1 gap-3";

  if (status === "idle") return <>{idleState}</>;

  if (status === "loading") {
    return (
      <div className={gridClass} role="status" aria-busy="true" aria-label="טוען תוצאות">
        {Array.from({ length: 6 }).map((_, i) => (
          <RestaurantCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <div role="alert" className="flex flex-col items-center rounded-xl border border-line bg-surface px-6 py-12 text-center">
        <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-expired-tint text-expired">
          <AlertCircle className="h-6 w-6" aria-hidden />
        </span>
        <h3 className="font-display text-xl font-semibold text-ink">לא הצלחנו לטעון את המקומות</h3>
        <p className="mt-1.5 max-w-sm text-sm text-ink-3">ייתכן שיש בעיית תקשורת זמנית. נסו שוב בעוד רגע.</p>
        {onRetry && (
          <Button variant="outline" className="mt-5" onClick={onRetry}>
            <RotateCcw /> נסו שוב
          </Button>
        )}
      </div>
    );
  }

  if (results.length === 0) return <>{emptyState}</>;

  return (
    <>
      <ul className={gridClass}>
        {results.map((result, index) => (
          <li
            key={result.business_id}
            className="animate-fadeInUp opacity-0"
            style={{ animationDelay: `${Math.min(index % 12, 8) * 40}ms` }}
          >
            <RestaurantCard
              restaurant={result}
              active={activeId === result.business_id}
              onHoverChange={onActiveChange ? (h) => onActiveChange(h ? result.business_id : null) : undefined}
            />
          </li>
        ))}
        {loadingMore &&
          Array.from({ length: layout === "grid" ? 3 : 2 }).map((_, i) => (
            <li key={`sk-${i}`} aria-hidden>
              <RestaurantCardSkeleton />
            </li>
          ))}
      </ul>

      {loadMoreError ? (
        <div role="alert" className="mt-6 flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-ink-2">לא הצלחנו לטעון מקומות נוספים.</p>
          {onRetryMore && (
            <Button variant="outline" size="sm" onClick={onRetryMore}>
              <RotateCcw /> נסו שוב
            </Button>
          )}
        </div>
      ) : (
        <div ref={loadMoreRef} className={cn("flex h-16 items-center justify-center", !hasMore && "h-0")} aria-hidden={!hasMore}>
          {hasMore && loadingMore && <Loader2 className="h-5 w-5 animate-spin text-ink-3" aria-hidden />}
        </div>
      )}
      <div role="status" aria-live="polite" className="sr-only">
        {loadingMore ? "טוען מקומות נוספים…" : results.length === 1 ? "מוצג מקום אחד" : `מוצגים ${results.length} מקומות`}
      </div>
      {!hasMore && !loadMoreError && results.length > 6 && (total === null || results.length >= total) && (
        <p className="mt-6 text-center text-sm text-ink-3">זה הכול — הצגנו את כל {results.length} המקומות.</p>
      )}
    </>
  );
}
