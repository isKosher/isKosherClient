"use client";
import Image from "next/image";
import { useLookupData } from "@/contexts/lookup-context";

/**
 * "Browse by kashrut" — a rail of the kashrut authorities that have an official
 * logo in the lookup data. Selecting one runs a filtered search.
 */
export default function KosherRail({ onSelect }: { onSelect: (name: string) => void }) {
  const { lookupData, isLoading } = useLookupData();
  const authorities = lookupData.kosher_types.filter((k) => !!k.kosher_icon_url);

  if (!isLoading && authorities.length === 0) return null;

  return (
    <section aria-labelledby="kosher-rail-title" className="mb-10">
      <div className="mb-3 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h2 id="kosher-rail-title" className="font-display text-xl font-semibold text-ink">
          לפי כשרות
        </h2>
        <span className="text-sm text-ink-3">בחרו גוף כשרות כדי לראות את המקומות שבהשגחתו</span>
      </div>
      <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:flex-wrap lg:overflow-visible">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <li key={i} className="w-[6.5rem] shrink-0" aria-hidden>
                <div className="shimmer h-[7.25rem] rounded-xl bg-sunken" />
              </li>
            ))
          : authorities.map((k) => (
              <li key={k.id} className="w-[6.5rem] shrink-0 snap-start">
                <button
                  type="button"
                  onClick={() => onSelect(k.name)}
                  className="group flex h-full w-full flex-col items-center gap-2 rounded-xl border border-line bg-surface p-3 text-center transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-lift"
                >
                  <span className="inline-flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg border border-line bg-white p-1">
                    <Image
                      src={k.kosher_icon_url}
                      alt=""
                      width={112}
                      height={112}
                      sizes="56px"
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span className="line-clamp-2 text-[13px] font-medium leading-tight text-ink group-hover:text-primary">
                    {k.name}
                  </span>
                </button>
              </li>
            ))}
      </ul>
    </section>
  );
}
