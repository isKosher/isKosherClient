"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { SiGooglemaps, SiWaze, SiWhatsapp } from "react-icons/si";
import { ChevronLeft, ChevronRight, MapPin, Star, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { LatLngExpression } from "leaflet";
import { BusinessDetailsResponse, GalleryImage } from "@/types";
import SquareGallery from "@/components/squareGallery";
import NearbyBusinesses from "@/components/get-nearby-businesses";
import KashrutPanel from "@/components/kosher/kashrut-panel";
import { FoodTypeTag } from "@/components/kosher/food-type-tag";
import { formatAddress, hasRealCoordinates, realPhotos } from "@/lib/kosher";
import { cn } from "@/lib/utils";
import { hasInAppHistory } from "@/lib/navigation-history";

type BusinessDetailsProps = {
  business: BusinessDetailsResponse;
  coordinates: LatLngExpression;
  /** Israel calendar date from the server render, for hydration-safe certificate status. */
  today?: string;
};

const BusinessDetails: React.FC<BusinessDetailsProps> = ({ business, coordinates, today }) => {
  const router = useRouter();
  const Map = useMemo(
    () =>
      dynamic(() => import("@/components/map"), {
        loading: () => <div className="shimmer h-full w-full bg-sunken" role="status" aria-label="טוען מפה" />,
        ssr: false,
      }),
    []
  );

  const lat = Array.isArray(coordinates) ? coordinates[0] : (coordinates as { lat: number }).lat;
  const lng = Array.isArray(coordinates) ? coordinates[1] : (coordinates as { lng: number }).lng;
  const hasCoordinates = hasRealCoordinates(lat, lng);

  // Only real photos supplied by the business — never stock imagery.
  const galleryImages: GalleryImage[] = realPhotos(business.business_photos).map((photo) => ({
    src: photo.url as string,
    alt: photo.photo_info || `תמונה מ${business.business_name}`,
  }));

  const address = formatAddress(business.location);
  const menu = business.food_item_types?.filter(Boolean) ?? [];

  const shareOnWhatsApp = () => {
    const text = window.location.href;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  const openNavigation = (app: "waze" | "google" | "location") => {
    if (!hasCoordinates) {
      toast.error("לא ניתן לפתוח ניווט, מיקום לא זמין");
      return;
    }
    if (app === "waze") {
      window.open(`https://waze.com/ul?ll=${lat},${lng}&navigate=yes`, "_blank");
    } else if (app === "google") {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, "_blank");
    } else {
      router.push(`/?tab=location&lat=${lat}&lng=${lng}&radius=10`);
    }
  };

  const goBack = () => {
    // Only step back when the previous entry belongs to this site (same page load); otherwise go home.
    if (hasInAppHistory() && window.history.length > 1) router.back();
    else router.push("/");
  };

  const actions = (
    <>
      <ActionButton onClick={() => openNavigation("waze")} icon={<SiWaze className="text-[#33CCFF]" />} label="Waze" />
      <ActionButton
        onClick={() => openNavigation("google")}
        icon={<SiGooglemaps className="text-[#4285F4]" />}
        label="Google Maps"
      />
      <ActionButton onClick={shareOnWhatsApp} icon={<SiWhatsapp className="text-[#25D366]" />} label="שיתוף" />
    </>
  );

  const mobileActions = (
    <>
      <ActionButton
        stacked
        onClick={() => openNavigation("waze")}
        icon={<SiWaze className="text-[#33CCFF]" />}
        label="Waze"
      />
      <ActionButton
        stacked
        onClick={() => openNavigation("google")}
        icon={<SiGooglemaps className="text-[#4285F4]" />}
        label="Google Maps"
      />
      <ActionButton stacked onClick={shareOnWhatsApp} icon={<SiWhatsapp className="text-[#25D366]" />} label="שיתוף" />
    </>
  );

  return (
    <div className="pb-24 lg:pb-0">
      {/* ---------------------------------------------------------------- */}
      {/* Header                                                            */}
      {/* ---------------------------------------------------------------- */}
      <div className="border-b border-line bg-surface">
        <div className="container pb-7 pt-4 md:pb-10 md:pt-6">
          <nav aria-label="פירורי לחם" className="mb-5 flex items-center gap-1 text-sm text-ink-3">
            <button
              type="button"
              onClick={goBack}
              className="-ms-2 inline-flex h-9 items-center gap-1 rounded-md px-2 font-medium text-ink-2 hover:bg-sunken hover:text-ink"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
              חזרה
            </button>
            <span aria-hidden className="text-line-strong">
              /
            </span>
            <Link href="/" className="rounded px-1 hover:text-ink hover:underline underline-offset-4">
              כל המקומות
            </Link>
            {business.location.city && (
              <>
                <span aria-hidden className="text-line-strong">
                  /
                </span>
                <span className="truncate">{business.location.city}</span>
              </>
            )}
          </nav>

          <div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-gold-ink">
                {[business.business_type, business.location.city].filter(Boolean).join(" · ")}
              </p>
              <h1 className="mt-1.5 font-display text-[2.1rem] font-semibold leading-[1.1] text-ink md:text-5xl">
                {business.business_name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {business.food_types?.map((type, i) => (
                  <FoodTypeTag key={`${type}-${i}`} type={type} size="md" />
                ))}
                {!!business.business_rating && <Rating rating={business.business_rating} />}
              </div>
              {address && (
                <p className="mt-3 flex items-center gap-1.5 text-[15px] text-ink-2">
                  <MapPin className="h-4 w-4 shrink-0 text-ink-3" aria-hidden />
                  {address}
                </p>
              )}
            </div>
          </div>

          {business.business_details && (
            <p className="mt-5 max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-ink-2 md:text-base">
              {business.business_details}
            </p>
          )}
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Body                                                              */}
      {/* ---------------------------------------------------------------- */}
      <div className="container py-8 md:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
          {/* Aside first in DOM order on mobile: kashrut is the most important information. */}
          <aside className="space-y-6 lg:order-2">
            <div className="space-y-6 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
              <KashrutPanel
                kosherTypes={business.kosher_types}
                certificates={business.kosher_certificates}
                supervisors={business.kosher_supervisors}
                today={today}
              />

              <section
                aria-labelledby="location-title"
                className="overflow-hidden rounded-xl border border-line bg-surface"
              >
                <div className="aspect-[4/3] w-full border-b border-line">
                  {hasCoordinates ? (
                    <Map position={coordinates} zoom={15} />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-sunken text-sm text-ink-3">
                      מיקום מדויק אינו זמין
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <h2 id="location-title" className="text-xs font-medium text-ink-3">
                    כתובת
                  </h2>
                  <p className="mt-1 font-medium text-ink">{address || "לא צוינה כתובת"}</p>
                  {business.location.location_details && business.location.location_details !== address && (
                    <p className="mt-1 text-sm text-ink-3">{business.location.location_details}</p>
                  )}
                  <div className="mt-4 hidden grid-cols-3 gap-2 md:grid">{actions}</div>
                </div>
              </section>
            </div>
          </aside>

          <div className="min-w-0 space-y-10 lg:order-1">
            {galleryImages.length > 0 && (
              <section aria-labelledby="photos-title">
                <h2 id="photos-title" className="mb-4 font-display text-2xl font-semibold text-ink">
                  תמונות
                </h2>
                <SquareGallery images={galleryImages} />
              </section>
            )}

            <section aria-labelledby="menu-title">
              <h2 id="menu-title" className="mb-4 font-display text-2xl font-semibold text-ink">
                מה יש לאכול
              </h2>
              {menu.length > 0 ? (
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {menu.map((item, i) => (
                    <li
                      key={`${item}-${i}`}
                      className="flex min-h-12 items-center gap-2.5 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-[15px] font-medium text-ink"
                    >
                      <UtensilsCrossed className="h-4 w-4 shrink-0 text-gold" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-3">העסק עדיין לא פירט את התפריט.</p>
              )}
            </section>

            <section aria-labelledby="nearby-title">
              <div className="mb-4 flex items-end justify-between gap-4">
                <h2 id="nearby-title" className="font-display text-2xl font-semibold text-ink">
                  מקומות נוספים באזור
                </h2>
                {hasCoordinates && (
                  <button
                    type="button"
                    onClick={() => openNavigation("location")}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-medium text-primary hover:bg-primary-tint"
                  >
                    הצג הכל
                    <ChevronLeft className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </div>
              {hasCoordinates ? (
                <NearbyBusinesses coordinates={coordinates} excludeId={business.business_id} />
              ) : (
                <p className="text-sm text-ink-3">מיקום העסק אינו ידוע, ולכן לא ניתן להציג מקומות קרובים.</p>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Mobile action bar */}
      <div
        data-mobile-bar
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-12px_hsl(222_38%_12%/0.18)] supports-[backdrop-filter]:backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-3 gap-2">{mobileActions}</div>
      </div>
    </div>
  );
};
export default BusinessDetails;

function ActionButton({
  onClick,
  icon,
  label,
  stacked = false,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  stacked?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex min-w-0 items-center justify-center rounded-lg border border-line-strong bg-surface font-medium text-ink transition-colors",
        stacked ? "h-14 flex-col gap-1 px-1 text-xs" : "h-11 gap-2 px-3 text-sm",
        "hover:border-ink-3 hover:bg-paper [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:shrink-0"
      )}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}

const Rating = ({ rating }: { rating: number | null }) => {
  const displayRating = rating || 0;
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-gold-tint px-3 text-sm font-medium text-gold-ink">
      <span className="flex items-center gap-0.5" aria-hidden>
        {[...Array(5)].map((_, i) => (
          <Star key={i} size={14} className={i < Math.round(displayRating) ? "fill-gold text-gold" : "text-gold/40"} />
        ))}
      </span>
      <span>
        <span className="sr-only">דירוג </span>
        {rating}
        <span className="sr-only"> מתוך 5</span>
      </span>
    </span>
  );
};
