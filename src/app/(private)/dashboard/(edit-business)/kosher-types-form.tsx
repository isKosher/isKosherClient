"use client";
import type React from "react";
import { useState } from "react";
import type { UserOwnedBusinessResponse } from "@/types";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { updateBusinessDetails } from "@/app/actions/dashboardAction";
import { useLookupData } from "@/contexts/lookup-context";
import SelectWithAdd from "@/components/select-with-add";
import { KosherSeal } from "@/components/kosher/kosher-seal";
import { foodCategory, type FoodCategory } from "@/lib/kosher";
import { cn } from "@/lib/utils";

const FOOD_CHIP_STYLES: Record<FoodCategory | "none", { chip: string; dot: string }> = {
  meat: { chip: "border-transparent bg-meat-tint text-meat", dot: "bg-meat" },
  dairy: { chip: "border-transparent bg-dairy-tint text-dairy", dot: "bg-dairy" },
  parve: { chip: "border-transparent bg-parve-tint text-parve", dot: "bg-parve" },
  none: { chip: "border-line bg-surface text-ink-2", dot: "bg-ink-3" },
};

const CHIP_CLASS = "inline-flex h-9 max-w-full items-center gap-1.5 rounded-full border ps-3 pe-1 text-sm font-medium";

/** Small round remove button inside a chip; the pseudo-element extends the hit area to 40px. */
const CHIP_REMOVE_CLASS =
  "relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-current opacity-70 transition-[opacity,background-color] after:absolute after:-inset-1.5 hover:bg-ink/10 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function SectionHeader({ id, title, count, hint }: { id: string; title: string; count: number; hint: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <h3 id={id} className="text-sm font-semibold text-ink">
          {title}
        </h3>
        <Badge variant="secondary" className="rounded-full tabular-nums">
          {count}
        </Badge>
      </div>
      <p className="text-xs text-ink-3">{hint}</p>
    </div>
  );
}

type KosherTypesFormProps = {
  business: UserOwnedBusinessResponse;
  onClose: (refreshData?: boolean, message?: string) => void;
};

export default function KosherTypesForm({ business, onClose }: KosherTypesFormProps) {
  const { lookupData, kosherTypes, addCustomKosherType, foodItemTypes, addCustomFoodItem } = useLookupData();

  const [selectedKosherTypes, setSelectedKosherTypes] = useState([...business.kosher_types]);
  const [selectedFoodTypes, setSelectedFoodTypes] = useState([...business.food_types]);
  const [selectedFoodItemTypes, setSelectedFoodItemTypes] = useState([...business.food_item_types]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper function to get kosher type details with icon
  const getKosherTypeDetails = (typeName: string) => {
    return lookupData.kosher_types.find((kt) => kt.name === typeName);
  };

  // Helper function to get food type options
  const getFoodTypeOptions = () => {
    return lookupData.food_types.map((ft) => ({
      id: ft.id,
      name: ft.name,
      isCustom: false,
    }));
  };

  const handleRemoveKosherType = (typeName: string) => {
    setSelectedKosherTypes(selectedKosherTypes.filter((type) => type.name !== typeName));
  };

  const handleRemoveFoodType = (typeName: string) => {
    setSelectedFoodTypes(selectedFoodTypes.filter((type) => type !== typeName));
  };

  const handleRemoveFoodItemType = (typeName: string) => {
    setSelectedFoodItemTypes(selectedFoodItemTypes.filter((type) => type !== typeName));
  };

  const handleAddKosherType = (typeName: string) => {
    // Check if already selected
    if (selectedKosherTypes.some((kt) => kt.name === typeName)) {
      return;
    }

    // Check if it's from lookup data or custom
    const existingType = lookupData.kosher_types.find((kt) => kt.name === typeName);

    if (existingType) {
      // Add existing type
      setSelectedKosherTypes([
        ...selectedKosherTypes,
        {
          id: existingType.id,
          name: existingType.name,
          kosher_icon_url: existingType.kosher_icon_url,
        },
      ]);
    } else {
      // Add as custom type
      const customType = addCustomKosherType(typeName);
      setSelectedKosherTypes([
        ...selectedKosherTypes,
        {
          id: customType.id,
          name: customType.name,
          kosher_icon_url: null,
        },
      ]);
    }
  };

  const handleAddFoodType = (typeName: string) => {
    if (!selectedFoodTypes.includes(typeName)) {
      setSelectedFoodTypes([...selectedFoodTypes, typeName]);
    }
  };

  const handleAddFoodItemType = (typeName: string) => {
    if (!selectedFoodItemTypes.includes(typeName)) {
      setSelectedFoodItemTypes([...selectedFoodItemTypes, typeName]);

      // Add to context if it's custom
      if (!lookupData.food_item_types.some((fit) => fit.name === typeName)) {
        addCustomFoodItem(typeName);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setIsLoading(true);
      setError(null);

      await updateBusinessDetails({
        business_id: business.business_id,
        kosher_types: selectedKosherTypes.map((type) => type.name),
        food_types: selectedFoodTypes,
        food_item_types: selectedFoodItemTypes,
      });

      onClose(true, "פרטי הכשרות עודכנו בהצלחה");
    } catch (err) {
      console.error("Failed to update kosher types:", err);
      setError(err instanceof Error ? err.message : "שגיאה בעדכון פרטי הכשרות");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-ink" dir="rtl">
      {/* Kosher Types Section */}
      <section className="space-y-4" aria-labelledby="kosher-types-heading">
        <SectionHeader
          id="kosher-types-heading"
          title="סוגי כשרות"
          count={selectedKosherTypes.length}
          hint="גופי הכשרות המפקחים על העסק"
        />

        {/* Selected Kosher Types */}
        {selectedKosherTypes.length > 0 && (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {selectedKosherTypes.map((type, index) => {
              const details = getKosherTypeDetails(type.name);
              return (
                <li
                  key={`${type.name}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper/50 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <KosherSeal name={type.name} iconUrl={details?.kosher_icon_url} size="sm" decorative />
                    <span className="truncate text-sm font-medium text-ink">{type.name}</span>
                    {!details && (
                      <Badge variant="accent" className="rounded-full">
                        חדש
                      </Badge>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-ink-3 hover:bg-expired-tint hover:text-expired"
                    onClick={() => handleRemoveKosherType(type.name)}
                    aria-label={`הסרת ${type.name}`}
                  >
                    <X aria-hidden />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        {/* Add Kosher Type */}
        <SelectWithAdd
          options={kosherTypes}
          value=""
          onChange={(value) => handleAddKosherType(value)}
          onAddCustom={(name) => handleAddKosherType(name)}
          placeholder="בחר או הוסף סוג כשרות"
          className="max-w-md"
          allowCustom={true}
          selectedItems={selectedKosherTypes.map((kt) => kt.name)}
        />
      </section>

      {/* Food Types Section */}
      <section className="space-y-4 border-t border-line pt-6" aria-labelledby="food-types-heading">
        <SectionHeader
          id="food-types-heading"
          title="סוגי מזון"
          count={selectedFoodTypes.length}
          hint="בשרי, חלבי או פרווה"
        />

        {/* Selected Food Types */}
        {selectedFoodTypes.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {selectedFoodTypes.map((type, index) => {
              const style = FOOD_CHIP_STYLES[foodCategory(type).key ?? "none"];
              return (
                <li key={`${type}-${index}`} className={cn(CHIP_CLASS, style.chip)}>
                  <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", style.dot)} aria-hidden />
                  <span className="min-w-0 truncate">{type}</span>
                  <button
                    type="button"
                    className={CHIP_REMOVE_CLASS}
                    onClick={() => handleRemoveFoodType(type)}
                    aria-label={`הסרת ${type}`}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {/* Add Food Type */}
        <SelectWithAdd
          options={getFoodTypeOptions()}
          value=""
          onChange={(value) => handleAddFoodType(value)}
          onAddCustom={(name) => handleAddFoodType(name)}
          placeholder="בחר או הוסף סוג מזון"
          className="max-w-md"
          allowCustom={false}
          selectedItems={selectedFoodTypes}
        />
      </section>

      {/* Food Item Types Section */}
      <section className="space-y-4 border-t border-line pt-6" aria-labelledby="food-items-heading">
        <SectionHeader
          id="food-items-heading"
          title="פריטי מזון"
          count={selectedFoodItemTypes.length}
          hint="המנות והמוצרים שהעסק מגיש"
        />

        {/* Selected Food Item Types */}
        {selectedFoodItemTypes.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {selectedFoodItemTypes.map((item, index) => (
              <li key={`${item}-${index}`} className={cn(CHIP_CLASS, FOOD_CHIP_STYLES.none.chip)}>
                <span className="min-w-0 truncate">{item}</span>
                <button
                  type="button"
                  className={CHIP_REMOVE_CLASS}
                  onClick={() => handleRemoveFoodItemType(item)}
                  aria-label={`הסרת ${item}`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Add Food Item Type */}
        <SelectWithAdd
          options={foodItemTypes}
          value=""
          onChange={(value) => handleAddFoodItemType(value)}
          onAddCustom={(name) => handleAddFoodItemType(name)}
          placeholder="בחר או הוסף פריט מזון"
          className="max-w-md"
          allowCustom={true}
          selectedItems={selectedFoodItemTypes}
        />
      </section>

      {/* Form Actions */}
      <div className="dialog-actions space-y-3">
        {error && (
          <div className="flex items-center gap-2 rounded-lg bg-expired-tint px-3 py-2.5 text-sm text-expired" role="alert">
            <X className="h-4 w-4 shrink-0" aria-hidden />
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onClose()} disabled={isLoading}>
            ביטול
          </Button>
          <Button type="submit" className="sm:min-w-28" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="animate-spin" aria-hidden />
                <span>שומר...</span>
              </>
            ) : (
              "שמירה"
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
