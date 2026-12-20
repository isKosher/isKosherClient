"use client";
import { useState, useEffect, useRef, useId, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, MapPin, Search, X } from "lucide-react";
import type { BusinessSearchResult } from "@/types";
import { getSearchTerm } from "@/app/actions/businessesAction";
import { useOnClickOutside } from "@/hooks/useOnClickOutside";
import { cn } from "@/lib/utils";

const MIN_CHARS = 2;
// Hebrew & Latin letters, digits, spaces and the punctuation common in Hebrew names (geresh, gershayim, hyphen).
const VALID_TERM = /^[֐-׿a-zA-Z0-9\s'"׳״\-.]+$/;

/** Highlights the part of `text` that matches `query`. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  const idx = q ? text.indexOf(q) : -1;
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-sm bg-gold-tint px-0.5 text-ink">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export default function SearchComponent({ autoFocus = false }: { autoFocus?: boolean }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<BusinessSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const router = useRouter();
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();
  const optionId = (i: number) => `${listboxId}-opt-${i}`;

  const closeResults = () => {
    setShowResults(false);
    setActiveIndex(-1);
  };

  useOnClickOutside(searchRef, closeResults);

  const trimmed = searchTerm.trim();
  const isValid = trimmed.length >= MIN_CHARS && VALID_TERM.test(trimmed);
  // The options listbox is rendered (and keyboard-navigable) only in this state.
  const listVisible = showResults && isValid && !loading && !failed && searchResults.length > 0;

  useEffect(() => {
    setActiveIndex(-1);
    if (!isValid) {
      setSearchResults([]);
      setLoading(false);
      setFailed(false);
      if (searchTerm.length === 0) setShowResults(false);
      return;
    }

    setShowResults(true);
    setLoading(true);
    let cancelled = false;

    const delayDebounce = setTimeout(async () => {
      try {
        const data = await getSearchTerm(trimmed);
        if (cancelled) return;
        const sortedResults = data
          .filter((business) => business.match_score != null && !isNaN(business.match_score))
          .map((business) => ({ ...business, match_score: Number.parseFloat(business.match_score.toString()) }))
          .sort((a, b) => b.match_score - a.match_score)
          .slice(0, 50);
        setSearchResults(sortedResults);
        setFailed(false);
      } catch (error) {
        console.error("Error fetching search results:", error);
        if (!cancelled) {
          setSearchResults([]);
          setFailed(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(delayDebounce);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmed, isValid]);

  // Keep the keyboard-highlighted option in view.
  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  const handleResultClick = (businessId: string) => {
    setShowResults(false);
    router.push(`/business/${businessId}`);
  };

  const clearSearch = () => {
    setSearchTerm("");
    setShowResults(false);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (showResults) {
        e.preventDefault();
        closeResults();
      } else if (searchTerm) {
        clearSearch();
      }
      return;
    }
    // Only act on the list the user can actually see (not while a new query is loading).
    if (!listVisible) {
      if (e.key === "ArrowDown" && searchResults.length && !loading) {
        e.preventDefault();
        setShowResults(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setShowResults(true);
      setActiveIndex((i) => (i + 1) % searchResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setShowResults(true);
      setActiveIndex((i) => (i <= 0 ? searchResults.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      const target = searchResults[activeIndex >= 0 ? activeIndex : 0];
      if (target) {
        e.preventDefault();
        handleResultClick(target.business_id);
      }
    }
  };

  const status = useMemo(() => {
    if (!showResults) return "";
    if (loading) return "מחפש…";
    if (failed) return "החיפוש נכשל";
    if (isValid)
      return searchResults.length === 1
        ? "נמצאה תוצאה אחת"
        : searchResults.length
          ? `נמצאו ${searchResults.length} תוצאות`
          : "לא נמצאו תוצאות";
    return "";
  }, [showResults, loading, failed, isValid, searchResults.length]);

  const open = showResults && (isValid || searchTerm.length > 0);

  return (
    <div ref={searchRef} className="relative w-full">
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3"
          aria-hidden
        />
        <input
          ref={inputRef}
          type="search"
          dir="rtl"
          role="combobox"
          aria-expanded={open}
          aria-controls={listVisible ? listboxId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={listVisible && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          aria-label="חיפוש מסעדה לפי שם, רחוב או עיר"
          autoComplete="off"
          enterKeyHint="search"
          autoFocus={autoFocus}
          className={cn(
            "h-14 w-full rounded-xl border border-input bg-surface pe-12 ps-12 text-base text-ink transition-[border-color,box-shadow] placeholder:text-ink-3",
            "hover:border-ink-3/60 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10",
            "[&::-webkit-search-cancel-button]:hidden",
            open && "rounded-b-none border-b-line focus:ring-0"
          )}
          placeholder="שם מסעדה, רחוב או עיר…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => {
            if (isValid) setShowResults(true);
          }}
        />

        <div className="absolute end-2 top-1/2 flex -translate-y-1/2 items-center">
          {loading && <Loader2 className="me-1 h-4 w-4 animate-spin text-ink-3" aria-hidden />}
          {searchTerm && (
            <button
              type="button"
              onClick={clearSearch}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-sunken hover:text-ink"
              aria-label="ניקוי החיפוש"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div role="status" aria-live="polite" className="sr-only">
        {status}
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-40 overflow-hidden rounded-b-xl border border-t-0 border-primary bg-surface shadow-float">
          {loading && searchResults.length === 0 ? (
            <ul className="space-y-1 p-2" aria-hidden>
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex items-center gap-3 rounded-lg px-3 py-3">
                  <div className="shimmer h-9 w-9 rounded-lg bg-sunken" />
                  <div className="flex-1 space-y-2">
                    <div className="shimmer h-3.5 w-1/3 rounded bg-sunken" />
                    <div className="shimmer h-3 w-1/2 rounded bg-sunken" />
                  </div>
                </li>
              ))}
            </ul>
          ) : failed ? (
            <p className="px-5 py-6 text-center text-sm text-ink-2">החיפוש לא הצליח. בדקו את החיבור ונסו שוב.</p>
          ) : !isValid ? (
            <p className="px-5 py-6 text-center text-sm text-ink-3">
              {trimmed.length < MIN_CHARS
                ? `הקלידו לפחות ${MIN_CHARS} תווים כדי לחפש`
                : "אפשר לחפש באותיות, מספרים ורווחים בלבד"}
            </p>
          ) : searchResults.length === 0 ? (
            <div className="px-5 py-6 text-center">
              <p className="text-sm font-medium text-ink">לא מצאנו מקום בשם &quot;{trimmed}&quot;</p>
              <p className="mt-1 text-sm text-ink-3">נסו שם של עיר או רחוב, או חפשו לפי מיקום.</p>
            </div>
          ) : (
            <ul
              id={listboxId}
              ref={listRef}
              role="listbox"
              aria-label="תוצאות חיפוש"
              className="max-h-[min(60vh,26rem)] overflow-y-auto overscroll-contain p-1.5"
            >
              {searchResults.map((restaurant, i) => (
                <li
                  key={restaurant.business_id}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === activeIndex}
                  className={cn(
                    "group flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                    i === activeIndex ? "bg-primary-tint" : "hover:bg-paper"
                  )}
                  onMouseEnter={() => setActiveIndex(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleResultClick(restaurant.business_id)}
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sunken text-ink-3">
                    <MapPin className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">
                      <Highlight text={restaurant.business_name} query={trimmed} />
                    </span>
                    <span className="block truncate text-sm text-ink-3">
                      <Highlight text={[restaurant.address, restaurant.city].filter(Boolean).join(", ")} query={trimmed} />
                    </span>
                  </span>
                  <ArrowLeft
                    className={cn(
                      "h-4 w-4 shrink-0 text-primary transition-opacity",
                      i === activeIndex ? "opacity-100" : "opacity-0"
                    )}
                    aria-hidden
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
