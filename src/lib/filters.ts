import { foodTypeNames } from "@/data/static-data";

/** Advanced-filter selection. Keys mirror the existing URL / API query parameters. */
export interface Filters {
  city: string;
  foodTypes: string[];
  businessTypes: string[];
  kosherTypes: string[];
  foodItemTypes: string[];
}

export const EMPTY_FILTERS: Filters = {
  city: "",
  foodTypes: [],
  businessTypes: [],
  kosherTypes: [],
  foodItemTypes: [],
};

export function countFilters(f: Filters): number {
  return (f.city ? 1 : 0) + f.foodTypes.length + f.businessTypes.length + f.kosherTypes.length + f.foodItemTypes.length;
}

export function hasFilters(f: Filters): boolean {
  return countFilters(f) > 0;
}

/** Builds the query string used both in the page URL and in the `/discover/filter` request. */
export function filtersToParams(f: Filters, page?: number): URLSearchParams {
  const params = new URLSearchParams();
  params.append("tab", "filter");
  if (page !== undefined) params.append("page", String(page));
  if (f.city) params.append("city", f.city.trim());
  f.foodTypes.forEach((t) => params.append("foodTypes", t));
  f.businessTypes.forEach((t) => params.append("businessTypes", t));
  f.kosherTypes.forEach((t) => params.append("kosherTypes", t));
  f.foodItemTypes.forEach((t) => params.append("foodItemTypes", t));
  return params;
}

export function filtersFromSearchParams(sp: URLSearchParams | { get(k: string): string | null; getAll(k: string): string[] }): Filters {
  return {
    city: sp.get("city") || "",
    foodTypes: sp.getAll("foodTypes").filter((t) => foodTypeNames.includes(t)),
    businessTypes: sp.getAll("businessTypes"),
    kosherTypes: sp.getAll("kosherTypes"),
    foodItemTypes: sp.getAll("foodItemTypes"),
  };
}

export function toggleValue(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** Flat list of active filter values, used to render removable chips. */
export function activeFilterChips(f: Filters): { key: keyof Filters; value: string; label: string }[] {
  const chips: { key: keyof Filters; value: string; label: string }[] = [];
  if (f.city) chips.push({ key: "city", value: f.city, label: f.city });
  f.foodTypes.forEach((v) => chips.push({ key: "foodTypes", value: v, label: v }));
  f.kosherTypes.forEach((v) => chips.push({ key: "kosherTypes", value: v, label: `כשרות ${v}` }));
  f.businessTypes.forEach((v) => chips.push({ key: "businessTypes", value: v, label: v }));
  f.foodItemTypes.forEach((v) => chips.push({ key: "foodItemTypes", value: v, label: v }));
  return chips;
}

export function removeFilterValue(f: Filters, key: keyof Filters, value: string): Filters {
  if (key === "city") return { ...f, city: "" };
  return { ...f, [key]: (f[key] as string[]).filter((v) => v !== value) };
}
