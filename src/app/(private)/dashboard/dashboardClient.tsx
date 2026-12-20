"use client";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Building,
  Building2,
  Check,
  ChevronRight,
  Edit,
  ExternalLink,
  FileText,
  ImageIcon,
  Info,
  MapPin,
  MoreHorizontal,
  Plus,
  ShieldCheck,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { UserOwnedBusinessResponse } from "@/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge, badgeVariants } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { KosherSeal } from "@/components/kosher/kosher-seal";
import { FoodTypeTag } from "@/components/kosher/food-type-tag";
import KosherSupervisorsList from "@/components/kosher-supervisors-list";
import KosherCertificatesList from "@/components/kosher-certificates-list";
import { getMyBusinessAction } from "@/app/actions/dashboardAction";
import BusinessDetailsForm from "./(edit-business)/business-details-form";
import KosherTypesForm from "./(edit-business)/kosher-types-form";
import SupervisorsForm from "./(edit-business)/supervisors-form";
import CertificatesForm from "./(edit-business)/certificates-form";
import PhotosForm from "./(edit-business)/photos-form";
import Link from "next/link";
import BusinessesAdminListSkeleton from "@/components/businesses-admin-list-skeleton";
import BusinessesAdminSearch from "@/components/businesses-admin-search";
import BusinessesAdminError from "@/components/businesses-admin-error";
import useAuth from "@/hooks/useAuth";
import { SealMark } from "@/components/brand/logo";
import {
  certificateStatus,
  formatAddress,
  israelToday,
  realCertificates,
  realPhotos,
  realSupervisors,
  type CertificateStatus,
} from "@/lib/kosher";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/* -------------------------------------------------------------------------- */
/* Derived, read-only insights — computed from the owner's own data only.     */
/* -------------------------------------------------------------------------- */

type EditSection = "details" | "kosher" | "supervisors" | "certificates" | "photos";

/** The business-level certificate state: the best status among its uploaded certificates. */
type CertState = CertificateStatus | "none";

const CERT_STATE: Record<
  CertState,
  { label: string; variant: "valid" | "notice" | "expired" | "secondary" | "outline" }
> = {
  valid: { label: "תעודה בתוקף", variant: "valid" },
  expiring: { label: "תעודה עומדת לפוג", variant: "notice" },
  expired: { label: "תוקף התעודה פג", variant: "expired" },
  undated: { label: "תוקף התעודה לא ידוע", variant: "secondary" },
  none: { label: "לא הועלתה תעודה", variant: "outline" },
};

const CERT_PRIORITY: CertificateStatus[] = ["valid", "expiring", "undated", "expired"];

function businessCertState(business: UserOwnedBusinessResponse, today: string): CertState {
  const certs = realCertificates(business.certificates);
  if (certs.length === 0) return "none";
  const statuses = new Set(certs.map((c) => certificateStatus(c, today)));
  return CERT_PRIORITY.find((s) => statuses.has(s)) ?? "undated";
}

type Check = { key: string; label: string; section: EditSection; done: boolean };

function profileChecks(business: UserOwnedBusinessResponse, cert: CertState): Check[] {
  return [
    {
      key: "details",
      label: "תיאור וטלפון",
      section: "details",
      done: !!business.business_details?.trim() && !!business.business_number?.trim(),
    },
    { key: "kosher", label: "גוף כשרות", section: "kosher", done: business.kosher_types.length > 0 },
    {
      key: "food",
      label: "סוגי מזון ומנות",
      section: "kosher",
      done: business.food_types.length > 0 && business.food_item_types.length > 0,
    },
    {
      key: "supervisor",
      label: "משגיח כשרות",
      section: "supervisors",
      done: realSupervisors(business.supervisors).length > 0,
    },
    {
      key: "certificate",
      label: "תעודת כשרות בתוקף",
      section: "certificates",
      done: cert === "valid" || cert === "expiring",
    },
    { key: "photos", label: "תמונות", section: "photos", done: realPhotos(business.business_photos).length > 0 },
  ];
}

type Insight = { cert: CertState; checks: Check[]; done: number; needsAttention: boolean };

const EDIT_TITLES: Record<EditSection, string> = {
  details: "עריכת פרטי העסק",
  kosher: "עריכת כשרות ותפריט",
  supervisors: "עריכת משגיחים",
  certificates: "עריכת תעודות כשרות",
  photos: "עריכת תמונות",
};

/* -------------------------------------------------------------------------- */
/* Small building blocks                                                       */
/* -------------------------------------------------------------------------- */

/** Header row for a section inside the detail panel: title on the start side, edit action on the end side. */
function SectionHeader({
  title,
  icon: Icon,
  onEdit,
  as: Heading = "h3",
  size = "md",
}: {
  title: string;
  icon?: LucideIcon;
  onEdit: () => void;
  as?: "h3" | "h4";
  size?: "md" | "lg";
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <Heading
        className={cn(
          "flex items-center gap-2 text-ink",
          size === "lg" ? "font-display text-xl font-semibold" : "text-sm font-semibold"
        )}
      >
        {Icon && <Icon className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden />}
        {title}
      </Heading>
      <Button variant={size === "lg" ? "outline" : "ghost"} size="sm" onClick={onEdit} className="shrink-0">
        <Edit aria-hidden /> עריכה
      </Button>
    </div>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-ink-3">{children}</p>;
}

function PhotosEmptyState({ onAdd }: { onAdd?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong bg-paper/60 px-4 py-8 text-center">
      <ImageIcon className="h-6 w-6 text-ink-3" aria-hidden />
      <p className="text-sm text-ink-2">עדיין לא הועלו תמונות</p>
      {onAdd && (
        <Button variant="link" size="sm" onClick={onAdd} className="h-auto p-0">
          הוספת תמונות
        </Button>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  tone = "default",
  loading,
}: {
  label: string;
  value: React.ReactNode;
  hint: string;
  tone?: "default" | "valid" | "attention";
  loading: boolean;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-lift md:p-5">
      <dt className="text-sm font-medium text-ink-2">{label}</dt>
      <dd className="mt-1.5">
        {loading ? (
          <Skeleton className="h-9 w-14" />
        ) : (
          <span
            className={cn(
              "font-display text-3xl font-semibold leading-none ltr-nums md:text-[2.15rem]",
              tone === "valid" ? "text-valid" : tone === "attention" ? "text-expired" : "text-primary"
            )}
          >
            {value}
          </span>
        )}
        {loading ? (
          <Skeleton className="mt-2 h-3 w-24" />
        ) : (
          <span className="mt-2 block text-xs leading-snug text-ink-3">{hint}</span>
        )}
      </dd>
    </div>
  );
}

function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={`${done} מתוך ${total}`}
      className="h-1.5 w-full overflow-hidden rounded-full bg-sunken"
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", pct === 100 ? "bg-valid" : "bg-primary")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dashboard                                                                   */
/* -------------------------------------------------------------------------- */

export default function DashboardClient() {
  const { user } = useAuth();
  const [userBusinesses, setUserBusinesses] = useState<UserOwnedBusinessResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBusiness, setSelectedBusiness] = useState<UserOwnedBusinessResponse | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editSection, setEditSection] = useState<EditSection>("details");
  const [searchTerm, setSearchTerm] = useState("");
  const [listView, setListView] = useState<"all" | "attention">("all");
  const detailRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const dialogBodyRef = useRef<HTMLDivElement>(null);

  // Data arrives on the client after mount, so this never affects server-rendered markup.
  const today = useMemo(() => israelToday(), []);

  const insights = useMemo(() => {
    const map = new Map<string, Insight>();
    for (const b of userBusinesses) {
      const cert = businessCertState(b, today);
      const checks = profileChecks(b, cert);
      map.set(b.business_id, {
        cert,
        checks,
        done: checks.filter((c) => c.done).length,
        needsAttention: cert !== "valid",
      });
    }
    return map;
  }, [userBusinesses, today]);

  const stats = useMemo(() => {
    const all = [...insights.values()];
    const total = all.length;
    const checksTotal = all.reduce((n, i) => n + i.checks.length, 0);
    const checksDone = all.reduce((n, i) => n + i.done, 0);
    return {
      total,
      complete: all.filter((i) => i.done === i.checks.length).length,
      // "Expiring" certificates are still valid today — they also count as needing attention.
      valid: all.filter((i) => i.cert === "valid" || i.cert === "expiring").length,
      attention: all.filter((i) => i.needsAttention).length,
      completion: checksTotal === 0 ? 0 : Math.round((checksDone / checksTotal) * 100),
    };
  }, [insights]);

  const refreshBusinessData = useCallback(async () => {
    try {
      setIsLoading(true);
      const businesses = await getMyBusinessAction();
      setUserBusinesses(businesses);

      if (selectedBusiness) {
        const updatedBusiness = businesses.find((b) => b.business_id === selectedBusiness.business_id);
        if (updatedBusiness) {
          setSelectedBusiness(updatedBusiness);
        }
      }
      setError(null);
    } catch (err) {
      console.error("Failed to refresh business data:", err);
      setError("לא הצלחנו לרענן את העסקים שלך. נסו שוב מאוחר יותר.");
    } finally {
      setIsLoading(false);
    }
  }, [selectedBusiness]);

  const handleDialogClose = (refreshData = false, message?: string) => {
    setEditDialogOpen(false);
    if (refreshData) {
      refreshBusinessData();
      if (message) {
        toast.success(message);
      }
    }
  };

  useEffect(() => {
    const updateUserBusinesses = async () => {
      try {
        setIsLoading(true);
        const businesses = await getMyBusinessAction();
        setUserBusinesses(businesses);
        setError(null);
        // On wide screens the detail panel sits beside the list — open the first business instead of an empty panel.
        if (businesses.length > 0 && window.matchMedia("(min-width: 1024px)").matches) {
          setSelectedBusiness((current) => current ?? businesses[0]);
        }
      } catch (err) {
        console.error("Failed to fetch user businesses:", err);
        setError("לא הצלחנו לטעון את העסקים שלך. נסו שוב מאוחר יותר.");
      } finally {
        setIsLoading(false);
      }
    };

    updateUserBusinesses();
  }, []);

  const isNarrow = () => typeof window !== "undefined" && !window.matchMedia("(min-width: 1024px)").matches;

  const scrollToTop = (el: HTMLElement | null) => {
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = el.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: Math.max(top, 0), behavior: reduce ? "auto" : "smooth" });
  };

  const handleEditSection = (business: UserOwnedBusinessResponse, section: EditSection) => {
    setSelectedBusiness(business);
    setEditSection(section);
    setEditDialogOpen(true);
  };

  const handleBusinessSelect = (business: UserOwnedBusinessResponse) => {
    setSelectedBusiness(business);
    setActiveTab("overview");
    // Phones show the list and the business one at a time: bring the opened business into view.
    if (isNarrow()) requestAnimationFrame(() => scrollToTop(detailRef.current));
  };

  const backToList = () => {
    setSelectedBusiness(null);
    requestAnimationFrame(() => scrollToTop(listRef.current));
  };

  const query = searchTerm.trim().toLowerCase();
  const filteredBusinesses = userBusinesses.filter((business) => {
    if (listView === "attention" && !insights.get(business.business_id)?.needsAttention) return false;
    if (!query) return true;
    return (
      business.business_name.toLowerCase().includes(query) ||
      (business.location?.city ?? "").toLowerCase().includes(query)
    );
  });

  const renderNoBusinesses = () => {
    const filtered = !!query || listView === "attention";
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface/60 px-5 py-10 text-center">
        <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-sunken text-ink-3">
          <Building2 className="h-5 w-5" aria-hidden />
        </span>
        <p className="font-display text-lg font-semibold text-ink">
          {query ? "לא נמצאו עסקים תואמים" : listView === "attention" ? "אין עסקים שדורשים טיפול" : "עדיין אין עסקים"}
        </p>
        <p className="mb-4 mt-1 max-w-xs text-sm leading-relaxed text-ink-2">
          {filtered ? "נסו לשנות את החיפוש או להציג את כל העסקים." : "הוסיפו את העסק הראשון שלכם — זה לוקח כמה דקות."}
        </p>
        {filtered ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchTerm("");
              setListView("all");
            }}
          >
            הצגת כל העסקים
          </Button>
        ) : (
          <Button asChild size="sm">
            <Link href="/dashboard/create-business">
              <Plus aria-hidden /> הוספת עסק חדש
            </Link>
          </Button>
        )}
      </div>
    );
  };

  const renderEditForm = () => {
    if (!selectedBusiness) return null;

    switch (editSection) {
      case "details":
        return <BusinessDetailsForm business={selectedBusiness} onClose={handleDialogClose} />;
      case "kosher":
        return <KosherTypesForm business={selectedBusiness} onClose={handleDialogClose} />;
      case "supervisors":
        return <SupervisorsForm business={selectedBusiness} onClose={handleDialogClose} />;
      case "certificates":
        return <CertificatesForm business={selectedBusiness} onClose={handleDialogClose} />;
      case "photos":
        return <PhotosForm business={selectedBusiness} onClose={handleDialogClose} />;
      default:
        return null;
    }
  };

  const selectedPhotos = selectedBusiness ? realPhotos(selectedBusiness.business_photos) : [];
  const selectedInsight = selectedBusiness ? insights.get(selectedBusiness.business_id) : undefined;
  const firstName = user?.name?.trim().split(/\s+/)[0];
  const statsLoading = isLoading && userBusinesses.length === 0;
  const isEmpty = !isLoading && !error && userBusinesses.length === 0;
  const failedWithoutData = !!error && userBusinesses.length === 0;
  const showStats = !isEmpty && (!error || userBusinesses.length > 0);

  return (
    <div className="pb-8 md:pb-12" dir="rtl">
      {/* ------------------------------------------------------------------ */}
      {/* Page header                                                        */}
      {/* ------------------------------------------------------------------ */}
      <section className="bg-primary text-primary-foreground [--ring:var(--gold-light)]">
        <div
          className={cn(
            "container flex flex-col gap-5 pt-7 sm:flex-row sm:items-end sm:justify-between md:pt-10",
            showStats || isEmpty ? "pb-16 md:pb-20" : "pb-8 md:pb-10"
          )}
        >
          <div className="min-w-0">
            <p className="flex items-center gap-3 text-sm font-medium text-gold-light">
              <span className="h-px w-8 bg-gold-light/70" aria-hidden />
              אזור בעלי עסקים
            </p>
            <h1 className="mt-2 font-display text-[2rem] font-semibold leading-tight md:text-[2.6rem]">
              {firstName ? `שלום, ${firstName}` : "לוח הבקרה"}
            </h1>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-primary-foreground/80">
              כאן מנהלים את פרטי העסק, הכשרות, המשגיחים, התעודות והתמונות — כפי שהם מוצגים ללקוחות באתר.
            </p>
          </div>
          <Button asChild className="self-start bg-surface text-primary hover:bg-gold-tint sm:self-auto">
            <Link href="/dashboard/create-business">
              <Plus aria-hidden /> הוספת עסק
            </Link>
          </Button>
        </div>
      </section>

      <div className="container">
        {/* Stats — overlap the header band */}
        {showStats && (
          <dl
            aria-label="סיכום העסקים שלי"
            className="relative z-10 -mt-10 mb-8 grid grid-cols-2 gap-3 md:-mt-12 md:mb-10 md:gap-4 lg:grid-cols-4"
          >
            <StatCard
              label="עסקים"
              value={stats.total}
              hint={stats.total === 0 ? "עדיין לא נוספו עסקים" : `${stats.complete} עם פרופיל מלא`}
              loading={statsLoading}
            />
            <StatCard
              label="תעודות בתוקף"
              value={stats.valid}
              hint={`מתוך ${stats.total} עסקים`}
              tone={stats.valid > 0 ? "valid" : "default"}
              loading={statsLoading}
            />
            <StatCard
              label="דורשים טיפול"
              value={stats.attention}
              hint="תעודה חסרה, פגה, עומדת לפוג או ללא תאריך"
              tone={stats.attention > 0 ? "attention" : "default"}
              loading={statsLoading}
            />
            <StatCard
              label="השלמת הפרופילים"
              value={`${stats.completion}%`}
              hint="ממוצע הפרטים שמולאו בכל העסקים"
              loading={statsLoading}
            />
          </dl>
        )}

        {/* First-run state: one clear next step instead of an empty list and empty panel. */}
        {isEmpty && (
          <section
            aria-labelledby="first-business-title"
            className="relative z-10 -mt-10 rounded-xl border border-line bg-surface p-6 shadow-lift md:-mt-12 md:p-10"
          >
            <SealMark className="h-12 w-12" />
            <h2 id="first-business-title" className="mt-5 font-display text-2xl font-semibold text-ink md:text-3xl">
              הוסיפו את העסק הראשון שלכם
            </h2>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-2">
              אחרי ההוספה העסק יופיע בחיפוש, ותוכלו לעדכן כאן בכל רגע את הכשרות, המשגיחים, התעודות והתמונות.
            </p>
            <ol className="mt-6 grid gap-3 sm:grid-cols-3">
              {["פרטי העסק והמיקום", "גוף הכשרות והתפריט", "משגיח ותעודת כשרות"].map((step, i) => (
                <li key={step} className="flex items-center gap-3 rounded-lg border border-line bg-paper/60 p-3">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-tint text-sm font-semibold text-primary ltr-nums">
                    {i + 1}
                  </span>
                  <span className="text-sm font-medium text-ink">{step}</span>
                </li>
              ))}
            </ol>
            <Button asChild size="lg" className="mt-6">
              <Link href="/dashboard/create-business">
                <Plus aria-hidden /> הוספת עסק חדש
              </Link>
            </Button>
          </section>
        )}

        <div
          className={cn(
            "grid grid-cols-1 gap-6 lg:items-start lg:gap-8",
            failedWithoutData ? "max-w-xl" : "lg:grid-cols-[360px_minmax(0,1fr)]",
            !showStats && "mt-8",
            isEmpty && "hidden"
          )}
        >
          {/* -------------------------------------------------------------- */}
          {/* Business list                                                   */}
          {/* -------------------------------------------------------------- */}
          <aside
            ref={listRef}
            aria-labelledby="my-businesses-title"
            className={cn("min-w-0 lg:sticky lg:top-20", selectedBusiness && "hidden lg:block")}
          >
            <div className="mb-3 flex min-h-10 flex-wrap items-center justify-between gap-2">
              <h2
                id="my-businesses-title"
                className="flex items-center gap-2 font-display text-xl font-semibold text-ink"
              >
                העסקים שלי
                {!isLoading && !error && (
                  <span className="rounded-full bg-sunken px-2 py-0.5 font-sans text-xs font-medium text-ink-2">
                    {userBusinesses.length}
                  </span>
                )}
              </h2>
              <BusinessesAdminSearch value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>

            {!error && userBusinesses.length > 0 && (
              <div role="group" aria-label="סינון העסקים" className="mb-3 inline-flex rounded-lg bg-sunken p-1">
                {(
                  [
                    { key: "all", label: "הכול", count: userBusinesses.length },
                    { key: "attention", label: "דורשים טיפול", count: stats.attention },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={listView === opt.key}
                    onClick={() => setListView(opt.key)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors",
                      listView === opt.key
                        ? "bg-surface text-ink shadow-[0_1px_2px_hsl(222_38%_12%/0.1)]"
                        : "text-ink-2 hover:text-ink"
                    )}
                  >
                    {opt.label}
                    <span className="ltr-nums text-xs text-ink-3">{opt.count}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="-m-1 p-1 lg:max-h-[calc(100dvh-12rem)] lg:overflow-y-auto">
              {!isLoading && !error && filteredBusinesses.length === 0 && renderNoBusinesses()}
              {error ? (
                <BusinessesAdminError message={error} onRetry={refreshBusinessData} />
              ) : isLoading && userBusinesses.length === 0 ? (
                <BusinessesAdminListSkeleton />
              ) : (
                <ul className="space-y-3">
                  {filteredBusinesses.map((business) => {
                    const isSelected = selectedBusiness?.business_id === business.business_id;
                    const [firstType] = business.kosher_types;
                    const insight = insights.get(business.business_id);
                    const cert = insight ? CERT_STATE[insight.cert] : null;

                    return (
                      <li key={business.business_id} className="relative">
                        <button
                          type="button"
                          onClick={() => handleBusinessSelect(business)}
                          aria-current={isSelected ? "true" : undefined}
                          className={cn(
                            "block w-full rounded-xl border p-4 pe-14 text-start transition-[border-color,background-color,box-shadow] duration-150",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                            isSelected
                              ? "border-primary bg-surface shadow-lift ring-1 ring-primary"
                              : "border-line bg-surface hover:border-line-strong hover:shadow-lift"
                          )}
                        >
                          <span className="flex items-start gap-3">
                            {firstType ? (
                              <KosherSeal
                                name={firstType.name}
                                iconUrl={firstType.kosher_icon_url}
                                size="sm"
                                decorative
                              />
                            ) : (
                              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-line-strong text-ink-3">
                                <ShieldCheck className="h-4 w-4" aria-hidden />
                              </span>
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block font-display text-lg font-semibold leading-snug text-ink">
                                {business.business_name}
                              </span>
                              <span className="mt-1 block truncate text-sm text-ink-2">
                                {[business.business_type, business.location?.city].filter(Boolean).join(" · ")}
                              </span>
                            </span>
                          </span>

                          {insight && cert && (
                            <span className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                              <span className={badgeVariants({ variant: cert.variant })}>{cert.label}</span>
                              <span className="inline-flex items-center gap-2 text-xs text-ink-3">
                                <span className="w-16">
                                  <ProgressBar
                                    done={insight.done}
                                    total={insight.checks.length}
                                    label={`השלמת הפרופיל של ${business.business_name}`}
                                  />
                                </span>
                                <span className="ltr-nums">
                                  {insight.done}/{insight.checks.length}
                                </span>
                              </span>
                            </span>
                          )}
                        </button>

                        {/* The wrapper keeps the original behavior: any click inside the menu (trigger or item)
                            also selects this business, exactly as when the menu lived inside the clickable card. */}
                        <div
                          className="absolute end-2 top-2"
                          onClick={() => {
                            // On phones selecting would swap the list for the business view while the menu is open;
                            // there, the chosen menu item selects the business instead (see handleEditSection).
                            if (!isNarrow()) handleBusinessSelect(business);
                          }}
                        >
                          <DropdownMenu dir="rtl">
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-ink-3"
                                aria-label={`פעולות לעסק ${business.business_name}`}
                              >
                                <MoreHorizontal aria-hidden />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="min-w-48">
                              <DropdownMenuItem onClick={() => handleEditSection(business, "details")}>
                                <Edit className="text-ink-3" aria-hidden /> עריכת פרטים
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEditSection(business, "kosher")}>
                                <ShieldCheck className="text-ink-3" aria-hidden /> עריכת כשרות ותפריט
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEditSection(business, "supervisors")}>
                                <Users className="text-ink-3" aria-hidden /> עריכת משגיחים
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEditSection(business, "certificates")}>
                                <FileText className="text-ink-3" aria-hidden /> עריכת תעודות
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEditSection(business, "photos")}>
                                <ImageIcon className="text-ink-3" aria-hidden /> עריכת תמונות
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          {/* -------------------------------------------------------------- */}
          {/* Business details                                                */}
          {/* -------------------------------------------------------------- */}
          <div ref={detailRef} className="min-w-0 scroll-mt-20">
            {selectedBusiness ? (
              <section aria-labelledby="business-detail-title" className="rounded-xl border border-line bg-surface">
                <header className="border-b border-line p-5 md:p-6">
                  <button
                    type="button"
                    onClick={backToList}
                    className="-ms-1 mb-4 inline-flex h-9 items-center gap-1 rounded-md px-1 text-sm font-medium text-ink-2 hover:text-primary lg:hidden"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden />
                    כל העסקים
                  </button>

                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-4">
                      {selectedBusiness.kosher_types[0] && (
                        <KosherSeal
                          name={selectedBusiness.kosher_types[0].name}
                          iconUrl={selectedBusiness.kosher_types[0].kosher_icon_url}
                          size="md"
                          decorative
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gold-ink">
                          {[selectedBusiness.business_type, selectedBusiness.location?.city]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        <h2
                          id="business-detail-title"
                          className="mt-1 font-display text-2xl font-semibold leading-tight text-ink md:text-3xl"
                        >
                          {selectedBusiness.business_name}
                        </h2>
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          {selectedInsight && (
                            <Badge variant={CERT_STATE[selectedInsight.cert].variant} className="h-6">
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                              {CERT_STATE[selectedInsight.cert].label}
                            </Badge>
                          )}
                          {selectedBusiness.food_types.map((type, index) => (
                            <FoodTypeTag key={index} type={type} />
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={`/business/${selectedBusiness.business_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink aria-hidden />
                          דף העסק באתר
                          <span className="sr-only">(נפתח בכרטיסייה חדשה)</span>
                        </Link>
                      </Button>
                      <Button size="sm" onClick={() => handleEditSection(selectedBusiness, "details")}>
                        <Edit aria-hidden /> עריכת פרטים
                      </Button>
                    </div>
                  </div>
                  {selectedBusiness.business_details && (
                    <p className="mt-4 max-w-prose text-sm leading-relaxed text-ink-2">
                      {selectedBusiness.business_details}
                    </p>
                  )}
                </header>

                <div className="p-5 md:p-6">
                  <Tabs dir="rtl" value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="no-scrollbar mb-6 flex w-full justify-start overflow-x-auto">
                      <TabsTrigger
                        value="overview"
                        className="min-h-9 flex-1 shrink-0 px-2 text-[13px] sm:px-3 sm:text-sm"
                      >
                        סקירה
                      </TabsTrigger>
                      <TabsTrigger
                        value="kosher"
                        className="min-h-9 flex-1 shrink-0 px-2 text-[13px] sm:px-3 sm:text-sm"
                      >
                        כשרות
                      </TabsTrigger>
                      <TabsTrigger
                        value="supervisors"
                        className="min-h-9 flex-1 shrink-0 px-2 text-[13px] sm:px-3 sm:text-sm"
                      >
                        משגיחים
                      </TabsTrigger>
                      <TabsTrigger
                        value="certificates"
                        className="min-h-9 flex-1 shrink-0 px-2 text-[13px] sm:px-3 sm:text-sm"
                      >
                        תעודות
                      </TabsTrigger>
                      <TabsTrigger
                        value="photos"
                        className="min-h-9 flex-1 shrink-0 px-2 text-[13px] sm:px-3 sm:text-sm"
                      >
                        תמונות
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent dir="rtl" value="overview" className="space-y-4">
                      {/* Profile completeness */}
                      {selectedInsight && (
                        <div className="rounded-lg border border-line bg-paper/60 p-4 md:p-5">
                          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-sm font-semibold text-ink">מה הלקוחות רואים</h3>
                            <p className="text-sm text-ink-2">
                              <span className="font-semibold text-ink ltr-nums">
                                {selectedInsight.done}/{selectedInsight.checks.length}
                              </span>{" "}
                              פרטים הושלמו
                            </p>
                          </div>
                          <ProgressBar
                            done={selectedInsight.done}
                            total={selectedInsight.checks.length}
                            label="השלמת פרופיל העסק"
                          />
                          <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
                            {selectedInsight.checks.map((check) => (
                              <li key={check.key} className="flex min-h-10 items-center justify-between gap-2">
                                <span className="flex items-center gap-2 text-sm">
                                  {check.done ? (
                                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-valid-tint text-valid">
                                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                                    </span>
                                  ) : (
                                    <span
                                      className="h-5 w-5 shrink-0 rounded-full border-[1.5px] border-dashed border-line-strong"
                                      aria-hidden
                                    />
                                  )}
                                  <span className={check.done ? "text-ink" : "text-ink-2"}>{check.label}</span>
                                  <span className="sr-only">{check.done ? "— הושלם" : "— חסר"}</span>
                                </span>
                                {!check.done && (
                                  <button
                                    type="button"
                                    onClick={() => handleEditSection(selectedBusiness, check.section)}
                                    className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                                  >
                                    השלמה
                                    <span className="sr-only">: {check.label}</span>
                                  </button>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {/* Business details */}
                        <div className="rounded-lg border border-line bg-paper/60 p-4 md:p-5">
                          <SectionHeader
                            title="פרטי העסק"
                            icon={Info}
                            onEdit={() => handleEditSection(selectedBusiness, "details")}
                          />
                          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm" dir="rtl">
                            <dt className="text-ink-3">סוג עסק</dt>
                            <dd className="text-ink">{selectedBusiness.business_type}</dd>

                            <dt className="text-ink-3">טלפון</dt>
                            <dd className="text-ink">
                              {selectedBusiness.business_number ? (
                                <span dir="ltr" className="ltr-nums">
                                  {selectedBusiness.business_number}
                                </span>
                              ) : (
                                <span className="text-ink-3">לא צוין</span>
                              )}
                            </dd>

                            {typeof selectedBusiness.business_rating === "number" &&
                              selectedBusiness.business_rating > 0 && (
                                <>
                                  <dt className="text-ink-3">דירוג</dt>
                                  <dd className="flex items-center gap-1 text-ink">
                                    <span className="ltr-nums">{selectedBusiness.business_rating}</span>
                                    <Star className="h-4 w-4 fill-gold text-gold" aria-hidden />
                                  </dd>
                                </>
                              )}

                            <dt className="text-ink-3">כתובת</dt>
                            <dd className="flex items-start gap-1.5 text-ink">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden />
                              {formatAddress(selectedBusiness.location) || <span className="text-ink-3">לא צוינה</span>}
                            </dd>

                            {selectedBusiness.location.region && (
                              <>
                                <dt className="text-ink-3">אזור</dt>
                                <dd className="text-ink">{selectedBusiness.location.region}</dd>
                              </>
                            )}

                            {selectedBusiness.location.location_details && (
                              <>
                                <dt className="col-span-2 mt-1 text-ink-3">פרטי מיקום</dt>
                                <dd className="col-span-2 leading-relaxed text-ink-2">
                                  {selectedBusiness.location.location_details}
                                </dd>
                              </>
                            )}
                          </dl>
                        </div>

                        {/* Kashrut summary */}
                        <div className="rounded-lg border border-line bg-paper/60 p-4 md:p-5">
                          <SectionHeader
                            title="כשרות ותפריט"
                            icon={ShieldCheck}
                            onEdit={() => handleEditSection(selectedBusiness, "kosher")}
                          />
                          <div className="space-y-4">
                            <div className="flex flex-wrap gap-1.5">
                              {selectedBusiness.kosher_types.length > 0 ? (
                                selectedBusiness.kosher_types.map((type) => (
                                  <Badge key={type.id} variant="accent">
                                    {type.name}
                                  </Badge>
                                ))
                              ) : (
                                <EmptyNote>לא צוין גוף כשרות</EmptyNote>
                              )}
                            </div>
                            <div>
                              <p className="mb-1.5 text-xs font-medium text-ink-3">סוגי מזון</p>
                              <div className="flex flex-wrap gap-1.5">
                                {selectedBusiness.food_types.length > 0 ? (
                                  selectedBusiness.food_types.map((type, index) => (
                                    <FoodTypeTag key={index} type={type} />
                                  ))
                                ) : (
                                  <EmptyNote>לא צוין</EmptyNote>
                                )}
                              </div>
                            </div>
                            <div>
                              <p className="mb-1.5 text-xs font-medium text-ink-3">פריטי מזון</p>
                              <div className="flex flex-wrap gap-1.5">
                                {selectedBusiness.food_item_types.length > 0 ? (
                                  selectedBusiness.food_item_types.map((item, index) => (
                                    <Badge key={index} variant="secondary">
                                      {item}
                                    </Badge>
                                  ))
                                ) : (
                                  <EmptyNote>לא צוין</EmptyNote>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Photos preview */}
                      <div className="rounded-lg border border-line bg-paper/60 p-4 md:p-5">
                        <SectionHeader
                          title="תמונות"
                          icon={ImageIcon}
                          onEdit={() => handleEditSection(selectedBusiness, "photos")}
                        />
                        {selectedPhotos.length > 0 ? (
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                            {selectedPhotos.map((photo, index) => (
                              <div
                                key={photo.id ?? index}
                                className="relative aspect-square overflow-hidden rounded-lg border border-line bg-sunken"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={photo.url || "/placeholder.svg"}
                                  alt={photo.photo_info || "תמונת עסק"}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <PhotosEmptyState onAdd={() => handleEditSection(selectedBusiness, "photos")} />
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent value="kosher">
                      <SectionHeader
                        title="פרטי כשרות"
                        size="lg"
                        onEdit={() => handleEditSection(selectedBusiness, "kosher")}
                      />
                      <div className="space-y-5">
                        <div>
                          <h4 className="mb-3 text-sm font-semibold text-ink">גופי כשרות</h4>
                          {selectedBusiness.kosher_types.length > 0 ? (
                            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              {selectedBusiness.kosher_types.map((type) => (
                                <li
                                  key={type.id}
                                  className="flex items-center gap-3 rounded-lg border border-line bg-paper/60 p-2.5 pe-4"
                                >
                                  <KosherSeal name={type.name} iconUrl={type.kosher_icon_url} size="md" decorative />
                                  <span className="font-display text-lg font-semibold leading-tight text-ink">
                                    {type.name}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <EmptyNote>לא צוין גוף כשרות</EmptyNote>
                          )}
                        </div>

                        <Separator className="bg-line" />

                        <div>
                          <h4 className="mb-3 text-sm font-semibold text-ink">סוגי מזון</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedBusiness.food_types.length > 0 ? (
                              selectedBusiness.food_types.map((type, index) => (
                                <FoodTypeTag key={index} type={type} size="md" />
                              ))
                            ) : (
                              <EmptyNote>לא צוין</EmptyNote>
                            )}
                          </div>
                        </div>

                        <Separator className="bg-line" />

                        <div>
                          <h4 className="mb-3 text-sm font-semibold text-ink">פריטי מזון</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedBusiness.food_item_types.length > 0 ? (
                              selectedBusiness.food_item_types.map((item, index) => (
                                <Badge key={index} variant="secondary" className="h-7 px-2.5 text-[13px]">
                                  {item}
                                </Badge>
                              ))
                            ) : (
                              <EmptyNote>לא צוין</EmptyNote>
                            )}
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="supervisors">
                      <SectionHeader
                        title="משגיחי כשרות"
                        size="lg"
                        onEdit={() => handleEditSection(selectedBusiness, "supervisors")}
                      />
                      <KosherSupervisorsList supervisors={selectedBusiness.supervisors} />
                    </TabsContent>

                    <TabsContent value="certificates">
                      <SectionHeader
                        title="תעודות כשרות"
                        size="lg"
                        onEdit={() => handleEditSection(selectedBusiness, "certificates")}
                      />
                      <KosherCertificatesList certificates={selectedBusiness.certificates} />
                    </TabsContent>

                    <TabsContent value="photos">
                      <SectionHeader
                        title="תמונות העסק"
                        size="lg"
                        onEdit={() => handleEditSection(selectedBusiness, "photos")}
                      />
                      {selectedPhotos.length > 0 ? (
                        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
                          {selectedPhotos.map((photo, index) => (
                            <li key={photo.id ?? index}>
                              <div className="aspect-square overflow-hidden rounded-lg border border-line bg-sunken">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={photo.url || "/placeholder.svg"}
                                  alt={photo.photo_info || "תמונת עסק"}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              {photo.photo_info && (
                                <p className="mt-1.5 text-sm leading-snug text-ink-2">{photo.photo_info}</p>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <PhotosEmptyState onAdd={() => handleEditSection(selectedBusiness, "photos")} />
                      )}
                    </TabsContent>
                  </Tabs>
                </div>
              </section>
            ) : failedWithoutData ? null : (
              <div className="hidden min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-line-strong p-8 text-center lg:flex">
                <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-sunken text-ink-3">
                  <Building className="h-6 w-6" aria-hidden />
                </span>
                <h2 className="font-display text-xl font-semibold text-ink">
                  {isLoading ? "טוען את העסקים שלך…" : "בחרו עסק לצפייה"}
                </h2>
                {!isLoading && (
                  <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">
                    לחצו על אחד העסקים ברשימה כדי לצפות בפרטים ולערוך אותם.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit dialog: fixed header, scrolling body, actions pinned to the bottom (see .dialog-actions). */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent
          className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
          onOpenAutoFocus={(event) => {
            // Start on the first text field, never on a remove/delete button.
            event.preventDefault();
            const body = dialogBodyRef.current;
            const field = body?.querySelector<HTMLElement>("input:not([type=hidden]):not([type=file]), textarea");
            (field ?? body)?.focus();
          }}
        >
          <DialogHeader className="shrink-0 border-b border-line px-5 pb-4 pe-14 pt-5 sm:px-6">
            <DialogTitle>{EDIT_TITLES[editSection]}</DialogTitle>
            <DialogDescription>{selectedBusiness?.business_name}</DialogDescription>
          </DialogHeader>
          <div
            ref={dialogBodyRef}
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 focus:outline-none sm:px-6 sm:pt-6"
          >
            {renderEditForm()}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
