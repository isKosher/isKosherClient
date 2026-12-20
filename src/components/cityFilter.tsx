"use client";

import type React from "react";
import { useState, useEffect, useRef, useId } from "react";
import axios from "axios";
import { Building2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useOnClickOutside } from "@/hooks/useOnClickOutside";

interface CityFilterProps {
  onSelectCity: (city: string) => void;
  onClearCity: () => void;
  loading: boolean;
  selectedCity?: string;
  id?: string;
}

const DEFAULT_RESOURCE_ID = "5c78e9fa-c2e2-4771-93ff-7f400a12f7ba";

/** City autocomplete backed by the official Israeli settlements list (data.gov.il). */
const CityFilter: React.FC<CityFilterProps> = ({ onSelectCity, onClearCity, loading, selectedCity = "", id }) => {
  const [searchTerm, setSearchTerm] = useState(selectedCity);
  const [cities, setCities] = useState<string[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const resourceId = useRef(DEFAULT_RESOURCE_ID);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const listRef = useRef<HTMLUListElement>(null);

  const closeList = () => {
    setIsDropdownOpen(false);
    setActiveIndex(-1);
  };

  useOnClickOutside(wrapperRef, closeList);

  useEffect(() => {
    setSearchTerm(selectedCity);
  }, [selectedCity]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await axios.get(
          "https://data.gov.il/api/3/action/package_search?q=%D7%A8%D7%A9%D7%99%D7%9E%D7%AA%20%D7%99%D7%A9%D7%95%D7%91%D7%99%D7%9D&rows=20"
        );
        const fetchedId = data.result.results[0].resources[0].id;
        if (fetchedId) resourceId.current = fetchedId;
      } catch (error) {
        console.error("Error fetching resource_id:", error);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (!searchTerm.trim() || searchTerm === selectedCity) {
      setIsDropdownOpen(false);
      setCities([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const { data } = await axios.get(
          `https://data.gov.il/api/3/action/datastore_search?resource_id=${resourceId.current}&q=${encodeURIComponent(
            searchTerm.trim()
          )}`
        );
        if (cancelled) return;
        const cityNames: string[] = Array.from(
          new Set<string>(
            data.result.records
              .map((record: Record<string, string>) => String(record["שם_ישוב"] ?? "").trim())
              .filter(Boolean)
          )
        );
        setCities(cityNames);
        setActiveIndex(-1);
        setIsDropdownOpen(true);
      } catch (error) {
        console.error("Error fetching cities:", error);
        if (!cancelled) setIsDropdownOpen(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [searchTerm, selectedCity]);

  const handleSelectCity = (city: string) => {
    closeList();
    setSearchTerm(city);
    onSelectCity(city);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (isDropdownOpen) {
        e.preventDefault();
        closeList();
      }
      return;
    }
    if (e.key === "Enter" && activeIndex < 0) {
      // Commit a city typed exactly as listed, without picking it from the list.
      const exact = cities.find((c) => c === searchTerm.trim());
      if (exact) {
        e.preventDefault();
        handleSelectCity(exact);
      }
      return;
    }
    if (!isDropdownOpen || cities.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % cities.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? cities.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelectCity(cities[activeIndex]);
    }
  };

  const open = isDropdownOpen && cities.length > 0;

  // Inside the mobile bottom sheet the field is last; make sure its suggestions are visible.
  useEffect(() => {
    if (open) listRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  return (
    <div className="relative" ref={wrapperRef}>
      <Building2 className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined}
        autoComplete="off"
        className="h-11 w-full rounded-lg border border-input bg-surface pe-10 ps-10 text-base text-ink transition-[border-color,box-shadow] placeholder:text-ink-3 hover:border-ink-3/60 focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/15 disabled:opacity-50 md:text-sm"
        placeholder="הקלידו שם עיר או יישוב"
        value={searchTerm}
        onChange={(e) => {
          const value = e.target.value;
          setSearchTerm(value);
          if (value === "") onClearCity();
        }}
        onKeyDown={onKeyDown}
        onFocus={() => cities.length > 0 && searchTerm !== selectedCity && setIsDropdownOpen(true)}
        disabled={loading}
      />
      {searchTerm && (
        <button
          type="button"
          className="absolute end-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 hover:bg-sunken hover:text-ink"
          onClick={() => {
            setSearchTerm("");
            onClearCity();
          }}
          aria-label="ניקוי העיר"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      {open && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label="ערים"
          className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto overscroll-contain rounded-lg border border-line bg-surface p-1 shadow-float"
        >
          {cities.map((city, i) => (
            <li
              key={city}
              id={`${listboxId}-${i}`}
              role="option"
              aria-selected={i === activeIndex}
              className={cn(
                "cursor-pointer rounded-md px-3 py-2.5 text-sm text-ink",
                i === activeIndex ? "bg-primary-tint" : "hover:bg-paper"
              )}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => handleSelectCity(city)}
            >
              {city}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
export default CityFilter;
