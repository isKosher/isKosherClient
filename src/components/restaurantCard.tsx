import Image from "next/image";
import Link from "next/link";
import { Car, ChevronLeft, Footprints, MapPin, ShieldCheck } from "lucide-react";
import type { BusinessPreview } from "@/types";
import { cn } from "@/lib/utils";
import { formatAddress, realKosherTypes, realPhotos } from "@/lib/kosher";
import { KosherSeal } from "@/components/kosher/kosher-seal";
import { FoodTypeTag } from "@/components/kosher/food-type-tag";

interface RestaurantCardProps {
  restaurant: BusinessPreview;
  /** Highlights the card (e.g. when its map pin is hovered). */
  active?: boolean;
  onHoverChange?: (hovering: boolean) => void;
  className?: string;
}

export default function RestaurantCard({ restaurant, active, onHoverChange, className }: RestaurantCardProps) {
  const kosherTypes = realKosherTypes(restaurant.kosher_types);
  const primaryKosher = kosherTypes[0];
  const photo = realPhotos(restaurant.business_photos)[0];
  const travel = restaurant.travel_info;
  const address = formatAddress(restaurant.location);
  const menu = restaurant.food_item_types?.filter(Boolean) ?? [];
  const hasTravel = !!travel && !!(travel.walking_duration || travel.driving_duration);

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl border bg-surface transition-[border-color,box-shadow,transform] duration-200 ease-out-soft",
        "hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift focus-within:border-primary/60",
        active ? "border-primary/70 shadow-lift" : "border-line",
        className
      )}
      onMouseEnter={onHoverChange ? () => onHoverChange(true) : undefined}
      onMouseLeave={onHoverChange ? () => onHoverChange(false) : undefined}
    >
      {photo?.url && (
        <div className="relative aspect-[16/9] overflow-hidden bg-sunken">
          <Image
            src={photo.url}
            alt={photo.photo_info || `תמונה מ${restaurant.business_name}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
            className="object-cover transition-transform duration-500 ease-out-soft group-hover:scale-[1.03]"
          />
        </div>
      )}

      <div className="flex flex-1 gap-3.5 p-4">
        {primaryKosher ? (
          <KosherSeal name={primaryKosher.name} iconUrl={primaryKosher.kosher_icon_url} decorative />
        ) : null}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 font-display text-[1.28rem] font-semibold leading-tight text-ink">
              <Link
                href={`/business/${restaurant.business_id}`}
                className="outline-none after:absolute after:inset-0 after:z-[1] after:rounded-xl focus-visible:after:ring-[3px] focus-visible:after:ring-inset focus-visible:after:ring-ring"
              >
                {restaurant.business_name}
              </Link>
            </h3>
            {(restaurant.food_types?.length ?? 0) > 0 && (
              <div className="flex shrink-0 flex-wrap justify-end gap-1">
                {restaurant.food_types.map((type, i) => (
                  <FoodTypeTag key={`${type}-${i}`} type={type} />
                ))}
              </div>
            )}
          </div>

          <p className="mt-1 flex min-w-0 items-center gap-1 text-sm text-ink-3">
            {restaurant.business_type && <span className="min-w-0 max-w-[45%] shrink-0 truncate">{restaurant.business_type}</span>}
            {address && (
              <>
                {restaurant.business_type && (
                  <span aria-hidden className="text-line-strong">
                    ·
                  </span>
                )}
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="truncate">{address}</span>
              </>
            )}
          </p>

          {menu.length > 0 && (
            <p className="mt-2 line-clamp-1 text-sm text-ink-2">
              <span className="sr-only">מה יש לאכול: </span>
              {menu.join(" · ")}
            </p>
          )}
        </div>
      </div>

      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line bg-paper/50 px-4 py-2 text-[13px]">
        <span className="flex min-w-0 items-center gap-1.5 text-ink">
          <ShieldCheck className={cn("h-4 w-4 shrink-0", primaryKosher ? "text-primary" : "text-ink-3")} aria-hidden />
          {primaryKosher ? (
            <span>
              <span className="text-ink-3">כשרות </span>
              <span className="font-semibold">{primaryKosher.name}</span>
              {kosherTypes.length > 1 && (
                <span className="text-ink-3"> ועוד {kosherTypes.length - 1}</span>
              )}
            </span>
          ) : (
            <span className="text-ink-3">לא צוינה כשרות</span>
          )}
        </span>

        {hasTravel && travel ? (
          <span className="flex shrink-0 items-center gap-2.5 text-ink-2">
            {travel.walking_duration && (
              <span className="flex items-center gap-1" title={travel.walking_distance ? `הליכה: ${travel.walking_distance}` : undefined}>
                <Footprints className="h-3.5 w-3.5 text-ink-3" aria-hidden />
                <span className="sr-only">הליכה</span>
                {travel.walking_duration}
              </span>
            )}
            {travel.driving_duration && (
              <span className="hidden items-center gap-1 min-[380px]:flex" title={travel.driving_distance ? `נסיעה: ${travel.driving_distance}` : undefined}>
                <Car className="h-3.5 w-3.5 text-ink-3" aria-hidden />
                <span className="sr-only">נסיעה</span>
                {travel.driving_duration}
              </span>
            )}
          </span>
        ) : (
          <ChevronLeft
            className="h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:-translate-x-0.5 group-hover:text-primary"
            aria-hidden
          />
        )}
      </div>
    </article>
  );
}

export function RestaurantCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface" aria-hidden>
      <div className="flex gap-3.5 p-4">
        <div className="shimmer h-14 w-14 shrink-0 rounded-lg bg-sunken" />
        <div className="flex-1 space-y-2.5 pt-1">
          <div className="flex justify-between gap-3">
            <div className="shimmer h-5 w-1/2 rounded bg-sunken" />
            <div className="shimmer h-5 w-12 rounded-full bg-sunken" />
          </div>
          <div className="shimmer h-3.5 w-3/4 rounded bg-sunken" />
          <div className="shimmer h-3.5 w-2/5 rounded bg-sunken" />
        </div>
      </div>
      <div className="mt-auto flex h-11 items-center border-t border-line px-4">
        <div className="shimmer h-3.5 w-1/3 rounded bg-sunken" />
      </div>
    </div>
  );
}
