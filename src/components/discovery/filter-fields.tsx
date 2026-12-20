"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { Check, ChevronDown, Search } from "lucide-react";
import { useLookupData } from "@/contexts/lookup-context";
import { foodTypeNames } from "@/data/static-data";
import { foodCategory } from "@/lib/kosher";
import { type Filters, toggleValue } from "@/lib/filters";
import CityFilter from "@/components/cityFilter";
import { cn } from "@/lib/utils";

const DOT = { meat: "bg-meat", dairy: "bg-dairy", parve: "bg-parve" } as const;
const ON = {
  meat: "border-meat bg-meat-tint text-meat",
  dairy: "border-dairy bg-dairy-tint text-dairy",
  parve: "border-parve bg-parve-tint text-parve",
} as const;

export function Chip({
  pressed,
  onClick,
  disabled,
  children,
  className,
  pressedClassName,
}: {
  pressed: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
  pressedClassName?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors disabled:opacity-50",
        pressed
          ? pressedClassName ?? "border-primary bg-primary-tint text-primary"
          : "border-line-strong bg-surface text-ink-2 hover:border-ink-3 hover:text-ink",
        className
      )}
    >
      {pressed && !pressedClassName && <Check className="-ms-0.5 h-3.5 w-3.5" aria-hidden />}
      {children}
    </button>
  );
}

function Section({
  title,
  hint,
  allSelected,
  onToggleAll,
  disabled,
  children,
}: {
  title: string;
  hint?: string;
  allSelected?: boolean;
  onToggleAll?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2.5 flex w-full items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-ink">{title}</span>
        <span className="flex items-baseline gap-3">
          {hint && <span className="text-xs text-ink-3">{hint}</span>}
          {onToggleAll && (
            <button
              type="button"
              onClick={onToggleAll}
              disabled={disabled}
              className="min-h-8 rounded px-1 text-xs font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50"
            >
              {allSelected ? "ניקוי הבחירה" : "בחירת הכל"}
            </button>
          )}
        </span>
      </legend>
      {children}
    </fieldset>
  );
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && b.every((x) => a.includes(x));

function CollapsibleChips<T>({
  items,
  limit,
  render,
  label,
}: {
  items: T[];
  limit: number;
  render: (item: T) => React.ReactNode;
  label: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, limit);
  return (
    <>
      <div className="flex flex-wrap gap-2">{visible.map(render)}</div>
      {items.length > limit && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-2.5 inline-flex min-h-9 items-center gap-1 rounded-md text-sm font-medium text-primary hover:underline underline-offset-4"
          aria-expanded={expanded}
        >
          {expanded ? "הצג פחות" : `הצג את כל ${items.length} ${label}`}
          <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} aria-hidden />
        </button>
      )}
    </>
  );
}

/** All advanced-filter controls. Used inline on desktop and inside a bottom sheet on mobile. */
export default function FilterFields({
  filters,
  onChange,
  disabled,
  idPrefix,
}: {
  filters: Filters;
  onChange: (next: Filters) => void;
  disabled?: boolean;
  idPrefix: string;
}) {
  const { businessTypes, foodItemTypes, lookupData, isLoading } = useLookupData();
  const [itemQuery, setItemQuery] = useState("");

  const kosherOptions = lookupData.kosher_types;
  const filteredItems = useMemo(() => {
    const q = itemQuery.trim();
    return q ? foodItemTypes.filter((o) => o.name.includes(q)) : foodItemTypes;
  }, [foodItemTypes, itemQuery]);

  const busy = disabled || isLoading;

  return (
    <div className="space-y-6">
      <Section
        title="חלבי, בשרי או פרווה"
        allSelected={sameSet(filters.foodTypes, foodTypeNames)}
        onToggleAll={() =>
          onChange({ ...filters, foodTypes: sameSet(filters.foodTypes, foodTypeNames) ? [] : [...foodTypeNames] })
        }
        disabled={busy}
      >
        <div className="flex flex-wrap gap-2">
          {foodTypeNames.map((type) => {
            const { key } = foodCategory(type);
            const pressed = filters.foodTypes.includes(type);
            return (
              <Chip
                key={type}
                pressed={pressed}
                disabled={busy}
                onClick={() => onChange({ ...filters, foodTypes: toggleValue(filters.foodTypes, type) })}
                pressedClassName={key ? ON[key] : undefined}
              >
                <span className={cn("h-2 w-2 rounded-full", key ? DOT[key] : "bg-ink-3")} aria-hidden />
                {type}
              </Chip>
            );
          })}
        </div>
      </Section>

      <Section
        title="כשרות"
        hint={filters.kosherTypes.length ? `נבחרו ${filters.kosherTypes.length}` : undefined}
        allSelected={kosherOptions.length > 0 && sameSet(filters.kosherTypes, kosherOptions.map((o) => o.name))}
        onToggleAll={() => {
          const all = kosherOptions.map((o) => o.name);
          onChange({ ...filters, kosherTypes: sameSet(filters.kosherTypes, all) ? [] : all });
        }}
        disabled={busy || kosherOptions.length === 0}
      >
        {isLoading ? (
          <ChipSkeletons count={8} />
        ) : (
          <CollapsibleChips
            items={kosherOptions}
            limit={10}
            label="סוגי הכשרות"
            render={(opt) => (
              <Chip
                key={opt.id}
                pressed={filters.kosherTypes.includes(opt.name)}
                disabled={busy}
                onClick={() => onChange({ ...filters, kosherTypes: toggleValue(filters.kosherTypes, opt.name) })}
                className="ps-1.5"
              >
                {opt.kosher_icon_url ? (
                  <span className="inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-line bg-white">
                    <Image src={opt.kosher_icon_url} alt="" width={28} height={28} className="h-full w-full object-contain" />
                  </span>
                ) : (
                  <span
                    aria-hidden
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-gold/60 bg-gold-tint font-display text-xs font-bold text-gold-ink"
                  >
                    {opt.name.charAt(0)}
                  </span>
                )}
                {opt.name}
              </Chip>
            )}
          />
        )}
      </Section>

      <Section
        title="סוג המקום"
        allSelected={businessTypes.length > 0 && sameSet(filters.businessTypes, businessTypes.map((o) => o.name))}
        onToggleAll={() => {
          const all = businessTypes.map((o) => o.name);
          onChange({ ...filters, businessTypes: sameSet(filters.businessTypes, all) ? [] : all });
        }}
        disabled={busy || businessTypes.length === 0}
      >
        {isLoading ? (
          <ChipSkeletons count={5} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {businessTypes.map((opt) => (
              <Chip
                key={opt.id}
                pressed={filters.businessTypes.includes(opt.name)}
                disabled={busy}
                onClick={() => onChange({ ...filters, businessTypes: toggleValue(filters.businessTypes, opt.name) })}
              >
                {opt.name}
              </Chip>
            ))}
          </div>
        )}
      </Section>

      <Section
        title="מה בא לכם לאכול?"
        hint={filters.foodItemTypes.length ? `נבחרו ${filters.foodItemTypes.length}` : undefined}
        allSelected={foodItemTypes.length > 0 && sameSet(filters.foodItemTypes, foodItemTypes.map((o) => o.name))}
        onToggleAll={() => {
          const all = foodItemTypes.map((o) => o.name);
          onChange({ ...filters, foodItemTypes: sameSet(filters.foodItemTypes, all) ? [] : all });
        }}
        disabled={busy || foodItemTypes.length === 0}
      >
        {isLoading ? (
          <ChipSkeletons count={10} />
        ) : (
          <>
            {foodItemTypes.length > 16 && (
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
                <input
                  type="search"
                  value={itemQuery}
                  onChange={(e) => setItemQuery(e.target.value)}
                  placeholder="חיפוש מנה — פיצה, שניצל, סושי…"
                  aria-label="חיפוש מנה ברשימה"
                  className="h-10 w-full rounded-lg border border-input bg-surface pe-3 ps-9 text-base text-ink placeholder:text-ink-3 focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/15 md:text-sm"
                />
              </div>
            )}
            {filteredItems.length === 0 ? (
              <p className="text-sm text-ink-3">לא נמצאה מנה בשם &quot;{itemQuery}&quot;</p>
            ) : (
              <CollapsibleChips
                key={itemQuery}
                items={filteredItems}
                limit={itemQuery ? 40 : 14}
                label="המנות"
                render={(opt) => (
                  <Chip
                    key={opt.id}
                    pressed={filters.foodItemTypes.includes(opt.name)}
                    disabled={busy}
                    onClick={() => onChange({ ...filters, foodItemTypes: toggleValue(filters.foodItemTypes, opt.name) })}
                  >
                    {opt.name}
                  </Chip>
                )}
              />
            )}
          </>
        )}
      </Section>

      <Section title="עיר">
        <label htmlFor={`${idPrefix}-city`} className="sr-only">
          עיר
        </label>
        <CityFilter
          id={`${idPrefix}-city`}
          onSelectCity={(city) => onChange({ ...filters, city })}
          onClearCity={() => onChange({ ...filters, city: "" })}
          loading={!!disabled}
          selectedCity={filters.city}
        />
      </Section>
    </div>
  );
}

function ChipSkeletons({ count }: { count: number }) {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="shimmer h-10 rounded-full bg-sunken" style={{ width: `${64 + ((i * 37) % 56)}px` }} />
      ))}
    </div>
  );
}
