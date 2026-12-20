"use client";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useInView } from "react-intersection-observer";
import { toast } from "sonner";
import { List, LocateFixed, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react";
import type { BusinessPreview, PageResponse } from "@/types";
import SearchComponent from "./search-term";
import ResultsList, { type ResultsStatus } from "./results-list";
import { useLookupData } from "@/contexts/lookup-context";
import { foodTypeNames } from "@/data/static-data";
import {
  getFilterPageAction,
  getNearbyBusinesses,
  getRestaurantsPageAction,
} from "@/app/actions/businessesAction";
import { getCityCoordinates } from "@/services/geoapify-service";
import LocationPanel, { RADIUS_PRESETS, type SearchLocation } from "./discovery/location-panel";
import FilterFields from "./discovery/filter-fields";
import KosherRail from "./discovery/kosher-rail";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { SealMark } from "@/components/brand/logo";
import { DEFAULT_SIZE_PAGE } from "@/lib/constants";
import {
  EMPTY_FILTERS,
  type Filters,
  activeFilterChips,
  countFilters,
  filtersFromSearchParams,
  filtersToParams,
  hasFilters,
  removeFilterValue,
} from "@/lib/filters";
import { countLabel, foodCategory } from "@/lib/kosher";
import { cn } from "@/lib/utils";

type Tab = "text" | "location" | "filter";
const TABS: { id: Tab; label: string; icon: typeof Search }[] = [
  { id: "text", label: "חיפוש", icon: Search },
  { id: "location", label: "קרוב אליי", icon: LocateFixed },
  { id: "filter", label: "סינון", icon: SlidersHorizontal },
];

const ResultsMap = dynamic(() => import("./discovery/results-map"), {
  ssr: false,
  loading: () => <div className="shimmer h-full w-full bg-sunken" role="status" aria-label="טוען מפה" />,
});

function dedupe(list: BusinessPreview[]): BusinessPreview[] {
  const seen = new Set<string>();
  return list.filter((b) => (seen.has(b.business_id) ? false : (seen.add(b.business_id), true)));
}

const isTab = (v: string | null): v is Tab => v === "text" || v === "location" || v === "filter";

export default function HomePage({ tab: initialTab }: { tab: Tab }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { error: contextError } = useLookupData();

  const [activeTab, setActiveTab] = useState<Tab>(isTab(initialTab) ? initialTab : "text");
  const [results, setResults] = useState<BusinessPreview[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  // Start in "loading" when the URL already describes a search, so deep links never flash the idle prompt.
  const [status, setStatus] = useState<ResultsStatus>(() => {
    if (initialTab === "location")
      return Number.isFinite(Number.parseFloat(searchParams.get("lat") ?? "")) ? "loading" : "idle";
    if (initialTab === "filter") return hasFilters(filtersFromSearchParams(searchParams)) ? "loading" : "idle";
    return "loading";
  });
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const nextPage = useRef(0);
  const requestId = useRef(0);
  // The last query string this component navigated to; URL changes matching it are our own.
  const expectedQs = useRef<string>(searchParams.toString());
  const activeTabRef = useRef<Tab>(activeTab);
  activeTabRef.current = activeTab;
  // Bumped on every tab switch / new lookup so late GPS or geocoding results are discarded.
  const locateToken = useRef(0);

  const [draftFilters, setDraftFilters] = useState<Filters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(EMPTY_FILTERS);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [location, setLocation] = useState<SearchLocation | null>(null);
  const [radius, setRadius] = useState(15);
  const radiusRef = useRef(radius);
  radiusRef.current = radius;
  const [locatingMode, setLocatingMode] = useState<"gps" | "city" | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [activeId, setActiveId] = useState<string | null>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const resultsTitleRef = useRef<HTMLHeadingElement>(null);
  const sheetOpenerRef = useRef<HTMLButtonElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const { ref: loadMoreRef, inView } = useInView({ rootMargin: "600px 0px" });

  useEffect(() => {
    if (contextError) toast.error("שגיאה בטעינת הנתונים", { description: contextError });
  }, [contextError]);

  /* ----------------------------------------------------------------------- */
  /* URL helpers                                                               */
  /* ----------------------------------------------------------------------- */
  const replaceQuery = useCallback(
    (params: URLSearchParams | null) => {
      const qs = params ? params.toString() : "";
      expectedQs.current = qs;
      router.replace(qs ? `/?${qs}` : "/", { scroll: false });
    },
    [router]
  );

  const locationParams = (loc: SearchLocation, r: number) => {
    const params = new URLSearchParams();
    params.append("tab", "location");
    params.append("lat", loc.latitude.toString());
    params.append("lng", loc.longitude.toString());
    params.append("radius", r.toString());
    if (loc.source === "city") params.append("place", loc.label);
    return params;
  };

  /* ----------------------------------------------------------------------- */
  /* Loaders — each bumps `requestId` so stale responses are ignored           */
  /* ----------------------------------------------------------------------- */
  const begin = () => {
    const id = ++requestId.current;
    setStatus("loading");
    setResults([]);
    setTotal(null);
    setHasMore(false);
    setLoadingMore(false);
    setLoadMoreError(false);
    setActiveId(null);
    setMobileView("list");
    return id;
  };

  const goIdle = () => {
    requestId.current++;
    setStatus("idle");
    setResults([]);
    setTotal(null);
    setHasMore(false);
    setLoadingMore(false);
  };

  const loadDiscover = useCallback(async () => {
    const id = begin();
    try {
      const page = await getRestaurantsPageAction(1);
      if (id !== requestId.current) return;
      setResults(dedupe(page.content));
      setTotal(page.total_elements ?? null);
      nextPage.current = 2;
      setHasMore(page.content.length > 0 && page.content.length < (page.total_elements ?? Infinity));
      setStatus("ready");
    } catch (error) {
      console.error("Error loading businesses:", error);
      if (id === requestId.current) setStatus("error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadNearby = useCallback(
    async (loc: SearchLocation, r: number) => {
      const id = begin();
      replaceQuery(locationParams(loc, r));
      try {
        const page = await getNearbyBusinesses(loc.latitude, loc.longitude, r);
        if (id !== requestId.current) return;
        setResults(dedupe(page.content));
        nextPage.current = 2;
        setHasMore(page.content.length >= DEFAULT_SIZE_PAGE);
        setStatus("ready");
      } catch (error) {
        console.error("Error loading nearby businesses:", error);
        if (id === requestId.current) setStatus("error");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [replaceQuery]
  );

  const runFilter = useCallback(
    async (f: Filters) => {
      setAppliedFilters(f);
      if (!hasFilters(f)) {
        goIdle();
        replaceQuery(new URLSearchParams("tab=filter"));
        return;
      }
      const id = begin();
      const params = filtersToParams(f);
      replaceQuery(params);
      try {
        const page = await getFilterPageAction(params.toString());
        if (id !== requestId.current) return;
        setResults(dedupe(page.content));
        setTotal(page.total_elements ?? null);
        nextPage.current = 1;
        setHasMore(page.content.length > 0 && page.content.length < (page.total_elements ?? Infinity));
        setStatus("ready");
      } catch (error) {
        console.error("Error searching restaurants:", error);
        if (id === requestId.current) setStatus("error");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [replaceQuery]
  );

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || loadMoreError || status !== "ready") return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      let page: PageResponse<BusinessPreview>;
      if (activeTab === "text") page = await getRestaurantsPageAction(nextPage.current);
      else if (activeTab === "location" && location)
        page = await getNearbyBusinesses(location.latitude, location.longitude, radius, nextPage.current);
      else if (activeTab === "filter") page = await getFilterPageAction(filtersToParams(appliedFilters, nextPage.current).toString());
      else return;

      if (id !== requestId.current) return;
      nextPage.current += 1;
      const merged = dedupe([...results, ...page.content]);
      const grew = merged.length > results.length;
      setResults(merged);
      if (activeTab === "location") setHasMore(grew && page.content.length >= DEFAULT_SIZE_PAGE);
      else setHasMore(grew && page.content.length > 0 && merged.length < (page.total_elements ?? Infinity));
    } catch (error) {
      console.error("Error fetching more restaurants:", error);
      // Keep hasMore so the user can retry; never claim the list is complete after a failure.
      if (id === requestId.current) setLoadMoreError(true);
    } finally {
      if (id === requestId.current) setLoadingMore(false);
    }
  }, [loadingMore, hasMore, loadMoreError, status, activeTab, location, radius, appliedFilters, results]);

  useEffect(() => {
    if (inView) loadMore();
  }, [inView, loadMore]);

  /* ----------------------------------------------------------------------- */
  /* Initial load from the URL                                                 */
  /* ----------------------------------------------------------------------- */
  useEffect(() => {
    if (activeTab === "location") {
      const lat = Number.parseFloat(searchParams.get("lat") ?? "");
      const lng = Number.parseFloat(searchParams.get("lng") ?? "");
      const r = Number.parseInt(searchParams.get("radius") ?? "", 10);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(r) && r > 0) {
        const place = searchParams.get("place");
        const loc: SearchLocation = {
          latitude: lat,
          longitude: lng,
          label: place || "המיקום שנבחר",
          source: place ? "city" : "url",
        };
        setLocation(loc);
        setRadius(r);
        loadNearby(loc, r);
      } else {
        goIdle();
      }
    } else if (activeTab === "filter") {
      const f = filtersFromSearchParams(searchParams);
      setDraftFilters(f);
      if (hasFilters(f)) runFilter(f);
      else {
        setAppliedFilters(EMPTY_FILTERS);
        goIdle();
      }
    } else {
      loadDiscover();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ----------------------------------------------------------------------- */
  /* Tabs                                                                      */
  /* ----------------------------------------------------------------------- */
  const switchTab = useCallback(
    (tab: Tab) => {
      if (tab === activeTab) return;
      locateToken.current++;
      setLocatingMode(null);
      activeTabRef.current = tab;
      setActiveTab(tab);
      setMobileView("list");
      setLocationError(null);
      if (tab === "text") {
        replaceQuery(null);
        loadDiscover();
      } else if (tab === "location") {
        if (location) loadNearby(location, radius);
        else {
          goIdle();
          replaceQuery(new URLSearchParams("tab=location"));
        }
      } else {
        setDraftFilters(appliedFilters);
        if (hasFilters(appliedFilters)) runFilter(appliedFilters);
        else {
          goIdle();
          replaceQuery(new URLSearchParams("tab=filter"));
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeTab, location, radius, appliedFilters, replaceQuery, loadDiscover, loadNearby, runFilter]
  );

  // React to navigation that did not originate here (navbar / footer links, back button).
  const queryString = searchParams.toString();
  useEffect(() => {
    if (queryString === expectedQs.current) return;
    expectedQs.current = queryString;
    const urlTab = searchParams.get("tab");
    const target: Tab = isTab(urlTab) ? urlTab : "text";

    if (target === "location") {
      const lat = Number.parseFloat(searchParams.get("lat") ?? "");
      const lng = Number.parseFloat(searchParams.get("lng") ?? "");
      const r = Number.parseInt(searchParams.get("radius") ?? "", 10);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(r) && r > 0) {
        const place = searchParams.get("place");
        const loc: SearchLocation = {
          latitude: lat,
          longitude: lng,
          label: place || "המיקום שנבחר",
          source: place ? "city" : "url",
        };
        locateToken.current++;
        activeTabRef.current = "location";
        setActiveTab("location");
        setLocation(loc);
        setRadius(r);
        loadNearby(loc, r);
        return;
      }
      if (activeTab !== "location") switchTab("location");
      else if (location) replaceQuery(locationParams(location, radius)); // keep the URL shareable
      return;
    }

    if (target === "filter") {
      const f = filtersFromSearchParams(searchParams);
      if (hasFilters(f)) {
        locateToken.current++;
        activeTabRef.current = "filter";
        setActiveTab("filter");
        setDraftFilters(f);
        runFilter(f);
        return;
      }
      if (activeTab !== "filter") switchTab("filter");
      else if (hasFilters(appliedFilters)) replaceQuery(filtersToParams(appliedFilters));
      return;
    }

    if (activeTab !== "text") switchTab("text");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString]);

  const onTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    // RTL: ArrowLeft moves forward, ArrowRight moves back.
    let nextIndex: number;
    if (e.key === "ArrowLeft") nextIndex = (index + 1) % TABS.length;
    else if (e.key === "ArrowRight") nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = TABS.length - 1;
    else return;
    e.preventDefault();
    const next = TABS[nextIndex];
    switchTab(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };

  /* ----------------------------------------------------------------------- */
  /* Location                                                                  */
  /* ----------------------------------------------------------------------- */
  const handleUseGps = () => {
    setLocationError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError("הדפדפן שלך אינו תומך באיתור מיקום. אפשר לחפש סביב עיר.");
      return;
    }
    const token = ++locateToken.current;
    setLocatingMode("gps");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (token !== locateToken.current) return;
        setLocatingMode(null);
        if (activeTabRef.current !== "location") return;
        const loc: SearchLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          label: "המיקום שלך",
          source: "gps",
        };
        setLocation(loc);
        loadNearby(loc, radiusRef.current);
      },
      (error) => {
        console.error("Error getting location:", error);
        if (token !== locateToken.current) return;
        setLocatingMode(null);
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? "לא ניתנה הרשאה לגישה למיקום. אפשר לאשר גישה בהגדרות הדפדפן, או לחפש סביב עיר."
            : "לא הצלחנו לאתר את המיקום שלך. נסו שוב, או חפשו סביב עיר."
        );
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60_000 }
    );
  };

  const handleSelectCity = async (city: string) => {
    setLocationError(null);
    const token = ++locateToken.current;
    setLocatingMode("city");
    try {
      const coords = await getCityCoordinates(city);
      if (token !== locateToken.current || activeTabRef.current !== "location") return;
      if (!coords) {
        setLocationError(`לא הצלחנו למצוא את המיקום של ${city}.`);
        return;
      }
      const loc: SearchLocation = { ...coords, label: city, source: "city" };
      setLocation(loc);
      await loadNearby(loc, radiusRef.current);
    } catch (error) {
      console.error("Error resolving city:", error);
      if (token === locateToken.current) setLocationError("לא הצלחנו למצוא את העיר. נסו שוב.");
    } finally {
      if (token === locateToken.current) setLocatingMode(null);
    }
  };

  const handleRadiusChange = (r: number) => {
    setRadius(r);
    if (location) loadNearby(location, r);
  };

  /* ----------------------------------------------------------------------- */
  /* Filters                                                                   */
  /* ----------------------------------------------------------------------- */
  /** Moves the viewport and keyboard focus to the results heading (respecting reduced motion). */
  const focusResults = () => {
    requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      resultsRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      resultsTitleRef.current?.focus({ preventScroll: true });
    });
  };

  const applyDraft = () => {
    setFilterSheetOpen(false);
    runFilter(draftFilters);
    focusResults();
  };

  const resetFilters = () => {
    setDraftFilters(EMPTY_FILTERS);
    runFilter(EMPTY_FILTERS);
  };

  const removeChip = (key: keyof Filters, value: string) => {
    const next = removeFilterValue(appliedFilters, key, value);
    setDraftFilters(next);
    runFilter(next);
  };

  const applyQuickFilter = (partial: Partial<Filters>) => {
    const f = { ...EMPTY_FILTERS, ...partial };
    locateToken.current++;
    activeTabRef.current = "filter";
    setActiveTab("filter");
    setDraftFilters(f);
    runFilter(f);
    focusResults();
  };

  const draftCount = countFilters(draftFilters);
  const appliedCount = countFilters(appliedFilters);
  const draftDirty = JSON.stringify(draftFilters) !== JSON.stringify(appliedFilters);
  const chips = useMemo(() => activeFilterChips(appliedFilters), [appliedFilters]);

  /* ----------------------------------------------------------------------- */
  /* Results header copy                                                       */
  /* ----------------------------------------------------------------------- */
  const heading = (() => {
    if (activeTab === "location")
      return {
        title: location ? `סביב ${location.label}` : "קרוב אליך",
        sub:
          status === "ready" && results.length > 0
            ? `${hasMore ? `${results.length}+ מקומות` : countLabel(results.length, "מקום אחד", "מקומות")} במרחק של עד ${radius} ק״מ`
            : "",
      };
    if (activeTab === "filter")
      return {
        title: "תוצאות הסינון",
        sub:
          status === "ready" && total !== null
            ? total === 1
              ? "מקום אחד מתאים"
              : `${total.toLocaleString("he-IL")} מקומות מתאימים`
            : "",
      };
    return {
      title: "כל המקומות",
      sub: status === "ready" && total !== null ? countLabel(total, "מקום כשר אחד", "מסעדות ובתי אוכל כשרים") : "",
    };
  })();

  const showMap = activeTab === "location" && !!location && status !== "idle";
  const nextRadius = RADIUS_PRESETS.find((r) => r > radius);

  return (
    <div className="pb-6">
      {/* ------------------------------------------------------------------ */}
      {/* Hero                                                                */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="container relative flex items-start justify-between gap-12 pb-20 pt-7 md:pb-28 md:pt-14">
          <div>
            <p className="flex items-center gap-3 text-sm font-medium text-gold-light">
              <span className="h-px w-8 bg-gold-light/70" aria-hidden />
              מדריך המסעדות הכשרות של ישראל
            </p>
            <h1 className="mt-2 max-w-3xl font-display text-[2.15rem] font-semibold leading-[1.08] tracking-[-0.01em] sm:text-5xl lg:text-[3.6rem]">
              איפה אוכלים כשר היום?
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-primary-foreground/80 md:text-lg">
              חפשו לפי שם, עיר או מיקום — וראו מיד מי נותן את הכשרות, מה בתפריט וכמה זמן הליכה.
            </p>
          </div>
          <ul className="mt-9 hidden w-[19rem] shrink-0 space-y-4 border-s border-primary-foreground/15 ps-8 text-[15px] leading-snug text-primary-foreground/85 xl:block">
            {[
              "גוף הכשרות של כל מקום — במבט אחד",
              "תעודת הכשרות ותוקפה, כשהעסק העלה אותה",
              "ניווט ב־Waze או ב־Google Maps בלחיצה",
            ].map((text) => (
              <li key={text} className="flex items-start gap-3">
                <SealMark className="mt-0.5 h-5 w-5 [&_circle]:stroke-gold-light [&_path:first-child]:fill-primary-foreground/15" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Search panel                                                         */}
      {/* ------------------------------------------------------------------ */}
      <div className="container relative z-10 -mt-14 md:-mt-20">
        <div className="max-w-4xl rounded-2xl border border-line bg-surface p-3 shadow-float sm:p-4 md:p-5">
          <div
            role="tablist"
            aria-label="אופן החיפוש"
            className="grid grid-cols-3 gap-1 rounded-xl bg-sunken p-1 sm:inline-grid sm:min-w-[26rem]"
          >
            {TABS.map((t, i) => {
              const Icon = t.icon;
              const selected = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  id={`tab-${t.id}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={selected ? `panel-${t.id}` : undefined}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => switchTab(t.id)}
                  onKeyDown={(e) => onTabKeyDown(e, i)}
                  className={cn(
                    "inline-flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 text-[13px] font-medium transition-[background-color,color,box-shadow] min-[380px]:gap-1.5 min-[380px]:px-3 min-[380px]:text-sm",
                    selected
                      ? "bg-surface text-ink shadow-[0_1px_2px_hsl(222_38%_12%/0.1)]"
                      : "text-ink-3 hover:text-ink"
                  )}
                >
                  <Icon className={cn("h-4 w-4", selected && "text-primary")} aria-hidden />
                  {t.label}
                  {t.id === "filter" && appliedCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                      {appliedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div
            key={activeTab}
            id={`panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="mt-4 animate-fadeInUp opacity-0"
          >
            {activeTab === "text" && (
              <div className="space-y-3">
                <SearchComponent />
                <div className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5">
                  <span className="shrink-0 text-xs text-ink-3">גישה מהירה</span>
                  {foodTypeNames.map((type) => {
                    const { key } = foodCategory(type);
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => applyQuickFilter({ foodTypes: [type] })}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-sm text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                      >
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            key === "meat" ? "bg-meat" : key === "dairy" ? "bg-dairy" : "bg-parve"
                          )}
                          aria-hidden
                        />
                        {type}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      switchTab("location");
                      handleUseGps();
                    }}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-sm text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                  >
                    <LocateFixed className="h-3.5 w-3.5" aria-hidden />
                    מקומות קרובים אליי
                  </button>
                </div>
              </div>
            )}

            {activeTab === "location" && (
              <LocationPanel
                location={location}
                radius={radius}
                onRadiusChange={handleRadiusChange}
                onUseGps={handleUseGps}
                onSelectCity={handleSelectCity}
                locatingMode={locatingMode}
                error={locationError}
              />
            )}

            {activeTab === "filter" && (
              <>
                {/* Desktop: inline */}
                <div className="hidden md:block">
                  <FilterFields
                    idPrefix="desk"
                    filters={draftFilters}
                    onChange={setDraftFilters}
                  />
                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
                    <Button variant="ghost" onClick={resetFilters} disabled={draftCount === 0 && appliedCount === 0}>
                      <X /> ניקוי הסינון
                    </Button>
                    <Button size="lg" onClick={applyDraft} disabled={draftCount === 0 && appliedCount === 0}>
                      <Search />
                      {draftDirty || appliedCount === 0 ? "הצגת תוצאות" : "רענון התוצאות"}
                      {draftCount > 0 && <span className="opacity-75">({draftCount})</span>}
                    </Button>
                  </div>
                </div>

                {/* Mobile: summary + bottom sheet */}
                <div className="md:hidden">
                  <button
                    type="button"
                    onClick={(e) => {
                      sheetOpenerRef.current = e.currentTarget;
                      setFilterSheetOpen(true);
                    }}
                    className="flex h-14 w-full items-center justify-between gap-3 rounded-xl border border-line-strong bg-surface px-4 text-start"
                  >
                    <span className="flex items-center gap-2.5">
                      <SlidersHorizontal className="h-5 w-5 text-primary" aria-hidden />
                      <span>
                        <span className="block text-base font-medium text-ink">
                          {appliedCount ? `${appliedCount} סינונים פעילים` : "בחירת סינון"}
                        </span>
                        <span className="block text-xs text-ink-3">כשרות, חלבי/בשרי, סוג מקום, מנה ועיר</span>
                      </span>
                    </span>
                    <span className="text-sm font-medium text-primary">{appliedCount ? "עריכה" : "פתיחה"}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filter sheet */}
      <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
        <SheetContent
          side="bottom"
          className="flex flex-col gap-0 p-0 md:hidden"
          dir="rtl"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (document.activeElement === document.body || !document.activeElement) sheetOpenerRef.current?.focus();
          }}
          onEscapeKeyDown={(e) => {
            // Escape inside an open autocomplete closes the list, not the whole sheet.
            if ((e.target as HTMLElement | null)?.getAttribute?.("aria-expanded") === "true") e.preventDefault();
          }}
        >
          <div className="border-b border-line px-5 pb-3 pt-5">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
            <SheetTitle>סינון מקומות</SheetTitle>
            <SheetDescription>בחרו כמה אפשרויות שתרצו — נציג מקומות שמתאימים להן.</SheetDescription>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
            <FilterFields idPrefix="mob" filters={draftFilters} onChange={setDraftFilters} />
          </div>
          <div className="flex items-center gap-3 border-t border-line bg-surface px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Button variant="ghost" onClick={() => setDraftFilters(EMPTY_FILTERS)} disabled={draftCount === 0 && appliedCount === 0}>
              ניקוי
            </Button>
            <Button size="lg" className="flex-1" onClick={applyDraft} disabled={draftCount === 0 && appliedCount === 0}>
              {draftCount === 0 && appliedCount > 0 ? "הסרת כל הסינונים" : "הצגת תוצאות"} {draftCount > 0 && `(${draftCount})`}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* ------------------------------------------------------------------ */}
      {/* Results                                                              */}
      {/* ------------------------------------------------------------------ */}
      <section ref={resultsRef} aria-labelledby="results-title" className="container mt-10 scroll-mt-24">
        {activeTab === "text" && <KosherRail onSelect={(name) => applyQuickFilter({ kosherTypes: [name] })} />}

        {status !== "idle" && (
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="results-title"
                ref={resultsTitleRef}
                tabIndex={-1}
                className="font-display text-2xl font-semibold text-ink outline-none md:text-[1.75rem]"
              >
                {heading.title}
              </h2>
              <p className="mt-0.5 min-h-5 text-sm text-ink-3" aria-live="polite">
                {heading.sub}
              </p>
            </div>
          </div>
        )}
        {status === "idle" && (
          <h2 id="results-title" className="sr-only">
            תוצאות
          </h2>
        )}

        {activeTab === "filter" && chips.length > 0 && status !== "idle" && (
          <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="סינונים פעילים">
            {chips.map((c) => (
              <button
                key={`${c.key}-${c.value}`}
                type="button"
                onClick={() => removeChip(c.key, c.value)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-primary/30 bg-primary-tint pe-2 ps-3 text-sm font-medium text-primary transition-colors hover:border-primary"
                aria-label={`הסרת הסינון ${c.label}`}
              >
                {c.label}
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 rounded-full px-2 text-sm font-medium text-ink-3 underline-offset-4 hover:text-ink hover:underline"
            >
              ניקוי הכול
            </button>
          </div>
        )}

        <div className={cn(showMap && "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-6")}>
          <div className={cn(showMap && mobileView === "map" && "hidden lg:block")}>
            <ResultsList
              results={results}
              status={status}
              loadingMore={loadingMore}
              hasMore={hasMore}
              loadMoreRef={loadMoreRef}
              total={activeTab === "location" ? null : total}
              loadMoreError={loadMoreError}
              onRetryMore={() => setLoadMoreError(false)}
              layout={showMap ? "list" : "grid"}
              activeId={activeId}
              onActiveChange={showMap ? setActiveId : undefined}
              onRetry={() => {
                if (activeTab === "text") loadDiscover();
                else if (activeTab === "location" && location) loadNearby(location, radius);
                else runFilter(appliedFilters);
              }}
              idleState={
                activeTab === "location" ? (
                  <IdleState
                    icon={<LocateFixed className="h-6 w-6" aria-hidden />}
                    title="מה כשר בסביבה?"
                    body="אשרו גישה למיקום או בחרו עיר, ונציג את המסעדות הכשרות הקרובות — עם זמני הליכה ונסיעה."
                  />
                ) : (
                  <IdleState
                    icon={<SlidersHorizontal className="h-6 w-6" aria-hidden />}
                    title="בחרו מה חשוב לכם"
                    body="סננו לפי גוף הכשרות, חלבי/בשרי/פרווה, סוג המקום, המנה או העיר — ואז הציגו את התוצאות."
                  />
                )
              }
              emptyState={
                activeTab === "location" ? (
                  <EmptyState
                    title={`לא מצאנו מקומות כשרים במרחק ${radius} ק״מ`}
                    body="נסו להרחיב את מרחק החיפוש או לחפש סביב עיר אחרת."
                    action={
                      nextRadius ? (
                        <Button variant="outline" onClick={() => handleRadiusChange(nextRadius)}>
                          הרחבה ל־{nextRadius} ק״מ
                        </Button>
                      ) : null
                    }
                  />
                ) : activeTab === "filter" ? (
                  <EmptyState
                    title="אין מקומות שתואמים לכל הסינונים"
                    body="נסו להסיר אחד הסינונים, או להתחיל מחדש."
                    action={
                      <Button variant="outline" onClick={resetFilters}>
                        ניקוי הסינון
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState title="אין עדיין מקומות להצגה" body="חזרו בקרוב — אנחנו מוסיפים מקומות כל הזמן." />
                )
              }
            />
          </div>

          {showMap && location && (
            <div
              className={cn(
                "overflow-hidden rounded-xl border border-line",
                "lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:block lg:h-[calc(100dvh-var(--header-h)-2rem)]",
                mobileView === "map" ? "h-[calc(100dvh-var(--header-h)-7rem)]" : "hidden"
              )}
            >
              <ResultsMap
                results={results}
                center={location}
                radiusKm={radius}
                activeId={activeId}
                onActiveChange={setActiveId}
                visible={mobileView === "map" || isDesktop}
              />
            </div>
          )}
        </div>
      </section>

      {/* Mobile floating actions */}
      {showMap && status === "ready" && results.length > 0 && (
        <div
          data-mobile-bar="lg"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <button
            type="button"
            onClick={() => setMobileView((v) => (v === "list" ? "map" : "list"))}
            className="pointer-events-auto inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper shadow-float"
          >
            {mobileView === "list" ? <MapIcon className="h-4 w-4" aria-hidden /> : <List className="h-4 w-4" aria-hidden />}
            {mobileView === "list" ? "הצגה על המפה" : "הצגה כרשימה"}
          </button>
        </div>
      )}
      {activeTab === "filter" && status === "ready" && (
        <div
          data-mobile-bar
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden"
        >
          <button
            type="button"
            onClick={(e) => {
                      sheetOpenerRef.current = e.currentTarget;
                      setFilterSheetOpen(true);
                    }}
            className="pointer-events-auto inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper shadow-float"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            עריכת הסינון {appliedCount > 0 && `(${appliedCount})`}
          </button>
        </div>
      )}
    </div>
  );
}

function IdleState({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong px-6 py-14 text-center">
      <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-tint text-primary">
        {icon}
      </span>
      <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-3">{body}</p>
    </div>
  );
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-line bg-surface px-6 py-14 text-center">
      <SealMark className="mb-4 h-12 w-12 opacity-30 grayscale" />
      <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-3">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
