"use client";

import { useFormContext } from "react-hook-form";
import { useEffect, useState, useRef, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Command, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { FormData } from "@/lib/schemaCreateBusiness";
import { useOnClickOutside } from "@/hooks/useOnClickOutside";
import { getCityRegion, getCoordinates, searchCities, searchStreets } from "@/services/geoapify-service";

const SUGGESTION_ITEM_CLASS =
  "min-h-10 cursor-pointer rounded-md px-3 py-2 text-start text-sm text-ink data-[selected=true]:bg-primary-tint data-[selected=true]:text-primary";

export function Step2Location() {
  const form = useFormContext<FormData>();

  const city = form.watch("location.city");
  const street = form.watch("location.address");
  const streetNumber = form.watch("location.street_number");
  // Display only: the region is resolved automatically from the selected city.
  const region = form.watch("location.region");

  const [cityInput, setCityInput] = useState(city || "");
  const [streetInput, setStreetInput] = useState(street || "");
  const [citySuggestions, setCitySuggestions] = useState<string[]>([]);
  const [streetSuggestions, setStreetSuggestions] = useState<string[]>([]);
  const [isLoadingCity, setIsLoadingCity] = useState(false);
  const [isLoadingStreet, setIsLoadingStreet] = useState(false);
  const [isLoadingRegion, setIsLoadingRegion] = useState(false);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [showStreetSuggestions, setShowStreetSuggestions] = useState(false);
  const [isCitySelected, setIsCitySelected] = useState(!!city);
  const [isStreetSelected, setIsStreetSelected] = useState(!!street);

  // Track the last processed city to prevent duplicate API calls
  const lastProcessedCityRef = useRef<string>("");

  // Create refs for the dropdown containers
  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const streetDropdownRef = useRef<HTMLDivElement>(null);

  // Create refs for input elements
  const cityInputRef = useRef<HTMLInputElement>(null);
  const streetInputRef = useRef<HTMLInputElement>(null);

  // Stable handlers for outside clicks
  const handleCityOutsideClick = useCallback(() => {
    setShowCitySuggestions(false);
  }, []);

  const handleStreetOutsideClick = useCallback(() => {
    setShowStreetSuggestions(false);
  }, []);

  // Use your custom hook for dropdowns
  useOnClickOutside(cityDropdownRef, handleCityOutsideClick);
  useOnClickOutside(streetDropdownRef, handleStreetOutsideClick);

  // Sync input states with form values when they change externally (only once)
  useEffect(() => {
    if (city !== cityInput) {
      setCityInput(city || "");
      setIsCitySelected(!!city);
    }
  }, [city]); // Remove cityInput from dependencies to prevent loops

  useEffect(() => {
    if (street !== streetInput) {
      setStreetInput(street || "");
      setIsStreetSelected(!!street);
    }
  }, [street]); // Remove streetInput from dependencies to prevent loops

  // Close all dropdowns when component mounts (only once)
  useEffect(() => {
    setShowCitySuggestions(false);
    setShowStreetSuggestions(false);
  }, []); // Empty dependency array

  // Update region when city changes - prevent duplicate calls
  useEffect(() => {
    const updateRegionForCity = async (selectedCity: string) => {
      // Prevent duplicate API calls
      if (lastProcessedCityRef.current === selectedCity) {
        return;
      }

      lastProcessedCityRef.current = selectedCity;

      if (!selectedCity) {
        form.setValue("location.region", "");
        return;
      }

      setIsLoadingRegion(true);
      try {
        const region = await getCityRegion(selectedCity);
        if (region) {
          form.setValue("location.region", region);
        } else {
          form.setValue("location.region", "");
          console.warn(`No region found for city: ${selectedCity}`);
        }
      } catch (error) {
        console.error("Error getting region for city:", error);
        toast.error("שגיאה בקבלת האזור לעיר");
        form.setValue("location.region", "");
      } finally {
        setIsLoadingRegion(false);
      }
    };

    if (city && isCitySelected) {
      updateRegionForCity(city);
    } else if (!city) {
      lastProcessedCityRef.current = "";
    }
  }, [city, isCitySelected]); // Minimal dependencies

  // Stable updateCoordinates function
  const updateCoordinates = useCallback(async () => {
    if (!city || !street) {
      return;
    }

    try {
      const coordinates = await getCoordinates(street, city, streetNumber);

      if (coordinates?.longitude && coordinates?.latitude) {
        form.setValue("location.latitude", coordinates.latitude);
        form.setValue("location.longitude", coordinates.longitude);
      } else {
        form.setValue("location.latitude", undefined);
        form.setValue("location.longitude", undefined);
      }
    } catch (error) {
      console.error("Error updating coordinates:", error);
      toast.error("שגיאה בקבלת קואורדינטות למיקום");
      form.setValue("location.latitude", undefined);
      form.setValue("location.longitude", undefined);
    }
  }, [city, street, streetNumber]); // Remove form from dependencies

  // Search cities with debouncing - prevent duplicate searches
  useEffect(() => {
    if (cityInput === "" && !isCitySelected) {
      setCitySuggestions([]);
      return;
    }

    if (cityInput.length < 2) {
      setCitySuggestions([]);
      return;
    }

    // Don't search if city is already selected and input matches
    if (isCitySelected && cityInput === city) {
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoadingCity(true);
      try {
        const cities = await searchCities(cityInput);
        setCitySuggestions(cities);

        // Show suggestions when typing and input is focused
        if (document.activeElement === cityInputRef.current && cities.length > 0) {
          setShowCitySuggestions(true);
        }
      } catch (error) {
        console.error("Error searching cities:", error);
        toast.error("שגיאה בחיפוש ערים");
        setCitySuggestions([]);
      } finally {
        setIsLoadingCity(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [cityInput, isCitySelected, city]); // Add city to prevent unnecessary searches

  // Search streets with debouncing - prevent duplicate searches
  useEffect(() => {
    if ((streetInput === "" && !isStreetSelected) || !city) {
      setStreetSuggestions([]);
      return;
    }

    if (streetInput.length < 2) {
      setStreetSuggestions([]);
      return;
    }

    // Don't search if street is already selected and input matches
    if (isStreetSelected && streetInput === street) {
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoadingStreet(true);
      try {
        const streets = await searchStreets(streetInput, city);
        setStreetSuggestions(streets);

        // Show suggestions when typing and input is focused
        if (document.activeElement === streetInputRef.current && streets.length > 0) {
          setShowStreetSuggestions(true);
        }
      } catch (error) {
        console.error("Error searching streets:", error);
        toast.error("שגיאה בחיפוש רחובות");
        setStreetSuggestions([]);
      } finally {
        setIsLoadingStreet(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [streetInput, city, isStreetSelected, street]); // Add street to prevent unnecessary searches

  // Update coordinates when address details change - with better debouncing
  useEffect(() => {
    if (city && street) {
      const timer = setTimeout(() => {
        updateCoordinates();
      }, 800);

      return () => clearTimeout(timer);
    }
  }, [updateCoordinates]); // Use the stable function reference

  // Stable handlers for input changes
  const handleCityInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCityInput(value);
    setIsCitySelected(false);

    if (value === "") {
      form.setValue("location.city", "");
      form.setValue("location.region", "");
      form.setValue("location.address", "");
      setStreetInput("");
      setIsStreetSelected(false);
      form.setValue("location.latitude", undefined);
      form.setValue("location.longitude", undefined);
      lastProcessedCityRef.current = "";
    }

    if (value !== "" && value.length >= 2) {
      setShowCitySuggestions(true);
    }
  }, []); // No dependencies needed

  const handleStreetInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setStreetInput(value);
      setIsStreetSelected(false);

      if (value === "") {
        form.setValue("location.address", "");
      }

      form.setValue("location.latitude", undefined);
      form.setValue("location.longitude", undefined);

      if (value !== "" && city && value.length >= 2) {
        setShowStreetSuggestions(true);
      }
    },
    [city]
  ); // Only city as dependency

  if (!form) return null;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-display text-xl font-semibold text-ink md:text-2xl">מיקום העסק</h2>
        <p className="text-sm text-ink-3">בחרו עיר ורחוב מתוך ההצעות כדי שנוכל למקם את העסק במפה.</p>
      </header>

      <div className="relative" ref={cityDropdownRef}>
        <FormField
          control={form.control}
          name="location.city"
          render={({ field }) => (
            <FormItem>
              <FormLabel>עיר</FormLabel>
              <div className="relative">
                <FormControl>
                  <Input
                    ref={cityInputRef}
                    placeholder="הקלד שם עיר (לפחות 2 תווים)..."
                    value={cityInput}
                    onChange={handleCityInputChange}
                    onFocus={() => {
                      if (cityInput !== "" && cityInput.length >= 2 && !isCitySelected) {
                        setShowCitySuggestions(true);
                      }
                      setShowStreetSuggestions(false);
                    }}
                    autoComplete="off"
                    className="pe-10"
                  />
                </FormControl>
                {(isLoadingCity || isLoadingRegion) && (
                  <Loader2
                    className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-3"
                    aria-hidden
                  />
                )}
              </div>
              {showCitySuggestions && citySuggestions.length > 0 && (
                <div className="absolute inset-x-0 z-20 mt-1 overflow-hidden rounded-lg border border-line bg-surface shadow-float">
                  <Command className="rounded-none bg-surface">
                    <CommandList>
                      <CommandGroup>
                        {citySuggestions.map((cityOption) => (
                          <CommandItem
                            key={cityOption}
                            onSelect={() => {
                              field.onChange(cityOption);
                              setCityInput(cityOption);
                              setIsCitySelected(true);
                              setShowCitySuggestions(false);
                              // Reset dependent fields
                              form.setValue("location.address", "");
                              setStreetInput("");
                              setIsStreetSelected(false);
                              form.setValue("location.latitude", undefined);
                              form.setValue("location.longitude", undefined);
                            }}
                            className={SUGGESTION_ITEM_CLASS}
                          >
                            {cityOption}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </div>
              )}
              {region && (
                <p className="text-xs text-ink-3">
                  אזור: <span className="font-medium text-ink-2">{region}</span>
                </p>
              )}
              {!region && form.formState.errors.location?.region?.message && (
                <p className="text-xs text-destructive">{form.formState.errors.location.region.message}</p>
              )}
              <FormMessage className="text-xs" />
            </FormItem>
          )}
        />
      </div>

      <div className="relative" ref={streetDropdownRef}>
        <FormField
          control={form.control}
          name="location.address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>רחוב</FormLabel>
              <div className="relative">
                <FormControl>
                  <Input
                    ref={streetInputRef}
                    placeholder="הקלד שם רחוב (לפחות 2 תווים)..."
                    value={streetInput}
                    onChange={handleStreetInputChange}
                    onFocus={() => {
                      if (streetInput !== "" && streetInput.length >= 2 && city && !isStreetSelected) {
                        setShowStreetSuggestions(true);
                      }
                      setShowCitySuggestions(false);
                    }}
                    autoComplete="off"
                    className="pe-10"
                    disabled={!city}
                  />
                </FormControl>
                {isLoadingStreet && (
                  <Loader2
                    className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-3"
                    aria-hidden
                  />
                )}
              </div>
              {!city && <p className="text-xs text-ink-3">יש לבחור עיר תחילה.</p>}
              {showStreetSuggestions && streetSuggestions.length > 0 && (
                <div className="absolute inset-x-0 z-20 mt-1 overflow-hidden rounded-lg border border-line bg-surface shadow-float">
                  <Command className="rounded-none bg-surface">
                    <CommandList>
                      <CommandGroup>
                        {streetSuggestions.map((streetOption, index) => (
                          <CommandItem
                            key={`${streetOption}-${index}`}
                            onSelect={() => {
                              field.onChange(streetOption);
                              setStreetInput(streetOption);
                              setIsStreetSelected(true);
                              setShowStreetSuggestions(false);
                              form.setValue("location.latitude", undefined);
                              form.setValue("location.longitude", undefined);
                            }}
                            className={SUGGESTION_ITEM_CLASS}
                          >
                            {streetOption}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </div>
              )}
              <FormMessage className="text-xs" />
            </FormItem>
          )}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-[10rem_1fr]">
        <FormField
          control={form.control}
          name="location.street_number"
          render={({ field }) => (
            <FormItem>
              <FormLabel>מספר בית</FormLabel>
              <FormControl>
                <Input
                  placeholder="הקלד מספר רחוב..."
                  type="number"
                  inputMode="numeric"
                  value={field.value || ""}
                  onChange={(e) => {
                    field.onChange(Number(e.target.value));
                    form.setValue("location.latitude", undefined);
                    form.setValue("location.longitude", undefined);
                  }}
                  disabled={!street}
                />
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="location.location_details"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                פרטים נוספים על המיקום <span className="font-normal text-ink-3">(רשות)</span>
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder="כניסה, קומה, או הוראות הגעה נוספות"
                  onChange={(e) => {
                    field.onChange(e.target.value);
                  }}
                />
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
