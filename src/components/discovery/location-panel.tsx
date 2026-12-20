"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Crosshair, Loader2, LocateFixed, MapPin, X } from "lucide-react";
import { searchCities } from "@/services/geoapify-service";
import { useOnClickOutside } from "@/hooks/useOnClickOutside";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const RADIUS_PRESETS = [1, 2, 5, 10, 15, 25, 50];

export interface SearchLocation {
  latitude: number;
  longitude: number;
  /** Human label: "המיקום שלך", a city name, or a generic label when restored from the URL. */
  label: string;
  source: "gps" | "city" | "url";
}

interface LocationPanelProps {
  location: SearchLocation | null;
  radius: number;
  onRadiusChange: (radius: number) => void;
  onUseGps: () => void;
  onSelectCity: (city: string) => void;
  /** Which lookup is in progress, if any. */
  locatingMode: "gps" | "city" | null;
  error: string | null;
}

export default function LocationPanel({
  location,
  radius,
  onRadiusChange,
  onUseGps,
  onSelectCity,
  locatingMode,
  error,
}: LocationPanelProps) {
  const presets = RADIUS_PRESETS.includes(radius) ? RADIUS_PRESETS : [...RADIUS_PRESETS, radius].sort((a, b) => a - b);
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const gpsBusy = locatingMode === "gps";

  // Radio-group keyboard pattern (RTL: ArrowLeft = next, ArrowRight = previous).
  const onRadioKeyDown = (e: React.KeyboardEvent, index: number) => {
    let next = -1;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = (index + 1) % presets.length;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = (index - 1 + presets.length) % presets.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = presets.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onRadiusChange(presets[next]);
    radioRefs.current[next]?.focus();
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-[auto_1fr] md:items-start">
        <Button
          size="lg"
          onClick={() => {
            if (!gpsBusy) onUseGps();
          }}
          aria-disabled={gpsBusy || undefined}
          className={cn("h-14 rounded-xl px-5 text-base", gpsBusy && "cursor-progress opacity-80")}
        >
          {gpsBusy ? <Loader2 className="animate-spin" aria-hidden /> : <LocateFixed aria-hidden />}
          {gpsBusy ? "מאתרים את מיקומך…" : "חפשו סביב המיקום שלי"}
        </Button>

        <div className="flex items-start gap-3">
          <span className="mt-4 shrink-0 text-sm text-ink-3">או</span>
          <CityLocationSearch onSelect={onSelectCity} busy={locatingMode === "city"} />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-expired-tint px-3.5 py-2.5 text-sm text-expired">
          {error}
        </p>
      )}

      <fieldset className="min-w-0">
        <legend className="mb-2 flex w-full items-center justify-between gap-3 text-sm">
          <span className="font-semibold text-ink">מרחק חיפוש</span>
          {location && (
            <span className="flex min-w-0 items-center gap-1 text-ink-3">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="truncate">סביב {location.label}</span>
            </span>
          )}
        </legend>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5" role="radiogroup" aria-label="מרחק חיפוש">
          {presets.map((km, i) => {
            const checked = radius === km;
            return (
              <button
                key={km}
                ref={(el) => {
                  radioRefs.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                onClick={() => onRadiusChange(km)}
                onKeyDown={(e) => onRadioKeyDown(e, i)}
                className={cn(
                  "inline-flex h-10 min-w-[4rem] shrink-0 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors",
                  checked
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-line-strong bg-surface text-ink-2 hover:border-ink-3 hover:text-ink"
                )}
              >
                {km} ק״מ
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

/** City autocomplete (Geoapify) used to search around a city instead of the device location. */
function CityLocationSearch({ onSelect, busy }: { onSelect: (city: string) => void; busy?: boolean }) {
  const [term, setTerm] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const [unavailable, setUnavailable] = useState(false);
  const selected = useRef<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  useOnClickOutside(ref, close);

  useEffect(() => {
    const q = term.trim();
    // Don't search again for the city that was just chosen.
    if (q.length < 2 || q === selected.current) {
      setCities([]);
      setOpen(false);
      setLoading(false);
      if (q.length < 2) setUnavailable(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const results = await searchCities(q);
        if (cancelled) return;
        setCities(results.slice(0, 8));
        setActive(-1);
        setOpen(true);
        setUnavailable(false);
      } catch (e) {
        console.error("City search failed:", e);
        if (!cancelled) {
          setCities([]);
          setOpen(false);
          setUnavailable(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [term]);

  const choose = (city: string) => {
    selected.current = city;
    setTerm(city);
    close();
    onSelect(city);
  };

  const listOpen = open && cities.length > 0;

  return (
    <div ref={ref} className="relative min-w-0 flex-1">
      <div className="relative">
        <Crosshair className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
        <input
          role="combobox"
          aria-expanded={listOpen}
          aria-controls={listOpen ? listboxId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={listOpen && active >= 0 ? `${listboxId}-${active}` : undefined}
          aria-label="חיפוש סביב עיר"
          aria-busy={busy || loading || undefined}
          autoComplete="off"
          value={term}
          onChange={(e) => {
            selected.current = null;
            setTerm(e.target.value);
          }}
          onFocus={() => cities.length && term.trim() !== selected.current && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              if (listOpen) {
                e.preventDefault();
                close();
              }
              return;
            }
            if (!listOpen || loading) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => (i + 1) % cities.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => (i <= 0 ? cities.length - 1 : i - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(cities[active >= 0 ? active : 0]);
            }
          }}
          placeholder="חפשו סביב עיר אחרת"
          className="h-14 w-full rounded-xl border border-input bg-surface pe-10 ps-10 text-base text-ink placeholder:text-ink-3 hover:border-ink-3/60 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
        />
        <span className="absolute end-1.5 top-1/2 flex -translate-y-1/2 items-center">
          {loading || busy ? (
            <Loader2 className="me-2 h-4 w-4 animate-spin text-ink-3" aria-hidden />
          ) : term ? (
            <button
              type="button"
              onClick={() => {
                selected.current = null;
                setTerm("");
              }}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-3 hover:bg-sunken hover:text-ink"
              aria-label="ניקוי"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </span>
      </div>

      {unavailable && (
        <p role="status" className="mt-2 rounded-md bg-gold-tint px-3 py-2 text-xs text-gold-ink">
          חיפוש לפי עיר אינו זמין כרגע. אפשר לחפש סביב המיקום הנוכחי.
        </p>
      )}

      {listOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="ערים"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-float"
        >
          {cities.map((city, i) => (
            <li
              key={city}
              id={`${listboxId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(city)}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-md px-3 py-2.5 text-sm text-ink",
                i === active ? "bg-primary-tint" : "hover:bg-paper"
              )}
            >
              <MapPin className="h-4 w-4 text-ink-3" aria-hidden />
              {city}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
