"use client";

import { useFormContext } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { DynamicCombobox } from "@/components/dynamic-combobox";
import { Loader2 } from "lucide-react";
import type { FormData } from "@/lib/schemaCreateBusiness";
import { useLookupData } from "@/contexts/lookup-context";
import { foodTypes } from "@/data/static-data";

export function Step3FoodAndKosher() {
  const form = useFormContext<FormData>();

  const {
    businessTypes,
    kosherTypes,
    foodItemTypes,
    isLoading,
    addCustomBusinessType,
    addCustomKosherType,
    addCustomFoodItem,
  } = useLookupData();

  if (!form) {
    return null;
  }

  const handleAddBusinessType = (name: string) => {
    const newType = addCustomBusinessType(name);
    form.setValue(
      "business_type",
      {
        ...newType,
        isCustom: newType.isCustom ?? false,
      },
      { shouldValidate: true }
    );
  };

  const handleAddKosherType = (name: string) => {
    const newType = addCustomKosherType(name);
    const currentTypes = form.getValues("kosher_types") || [];
    form.setValue("kosher_types", [...currentTypes, { ...newType, isCustom: newType.isCustom ?? false }], {
      shouldValidate: true,
    });
  };

  const handleAddFoodItem = (name: string) => {
    const newItem = addCustomFoodItem(name);
    const currentItems = form.getValues("food_items") || [];
    form.setValue("food_items", [...currentItems, { ...newItem, isCustom: newItem.isCustom ?? false }], {
      shouldValidate: true,
    });
  };

  if (isLoading) {
    return (
      <div role="status" className="flex min-h-[360px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
        <p className="text-sm text-ink-3">טוען נתונים...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-display text-xl font-semibold text-ink md:text-2xl">סוגי אוכל וכשרות</h2>
        <p className="text-sm text-ink-3">סוג העסק, גופי הכשרות ומה מגישים בו.</p>
      </header>

      <FormField
        control={form.control}
        name="business_type"
        render={({ field }) => (
          <FormItem>
            <FormLabel>סוג העסק</FormLabel>
            <FormControl>
              <DynamicCombobox
                options={businessTypes}
                selected={field.value ? [{ ...field.value, id: field.value.id || "" }] : []}
                onSelect={(option) => {
                  form.setValue(
                    "business_type",
                    {
                      ...option,
                      isCustom: option.isCustom ?? false,
                    },
                    { shouldValidate: true }
                  );
                }}
                onRemove={() =>
                  form.setValue(
                    "business_type",
                    {
                      name: "",
                      id: "",
                      isCustom: false,
                    },
                    { shouldValidate: true }
                  )
                }
                onAdd={handleAddBusinessType}
                placeholder="בחר סוג עסק"
                emptyText="לא נמצאו תוצאות"
                addNewText="הוסף סוג עסק חדש"
                multiple={false}
              />
            </FormControl>
            {/* The schema reports this error on the nested `business_type.name`, which FormMessage does not read. */}
            {form.formState.errors.business_type?.name?.message ? (
              <p role="alert" className="text-xs font-medium leading-relaxed text-destructive">
                {form.formState.errors.business_type.name.message}
              </p>
            ) : (
              <FormMessage className="text-xs" />
            )}
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="kosher_types"
        render={({ field }) => (
          <FormItem>
            <FormLabel>סוגי כשרות</FormLabel>
            <FormControl>
              <DynamicCombobox
                options={kosherTypes}
                selected={(field.value || []).map((option) => ({
                  ...option,
                  id: option.id || "",
                }))}
                onSelect={(option) => {
                  const current = field.value || [];
                  form.setValue("kosher_types", [...current, { ...option, isCustom: option.isCustom ?? false }], {
                    shouldValidate: true,
                  });
                }}
                onRemove={(option) => {
                  const current = field.value || [];
                  form.setValue(
                    "kosher_types",
                    current.filter((item) => item.id !== option.id),
                    { shouldValidate: true }
                  );
                }}
                onAdd={handleAddKosherType}
                placeholder="בחר סוגי כשרות"
                emptyText="לא נמצאו תוצאות"
                addNewText="הוסף סוג כשרות חדש"
                multiple
              />
            </FormControl>
            <FormMessage className="text-xs" />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="food_types"
        render={({ field }) => (
          <FormItem>
            <FormLabel>סוג אוכל</FormLabel>
            <FormControl>
              <DynamicCombobox
                options={[...foodTypes]}
                selected={(field.value || []).map((option) => ({
                  ...option,
                  id: option.id || "",
                }))}
                onSelect={(option) => {
                  const current = field.value || [];
                  form.setValue("food_types", [...current, option], { shouldValidate: true });
                }}
                onRemove={(option) => {
                  const current = field.value || [];
                  form.setValue(
                    "food_types",
                    current.filter((item) => item.id !== option.id),
                    { shouldValidate: true }
                  );
                }}
                placeholder="בחר סוג אוכל"
                emptyText="לא נמצאו תוצאות"
                addNewText=""
                multiple
                allowCustom={false}
              />
            </FormControl>
            <FormMessage className="text-xs" />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="food_items"
        render={({ field }) => (
          <FormItem>
            <FormLabel>פריטי מזון</FormLabel>
            <FormControl>
              <DynamicCombobox
                options={foodItemTypes}
                selected={(field.value || []).map((option) => ({
                  ...option,
                  id: option.id || "",
                }))}
                onSelect={(option) => {
                  const current = field.value || [];
                  form.setValue("food_items", [...current, { ...option, isCustom: option.isCustom ?? false }], {
                    shouldValidate: true,
                  });
                }}
                onRemove={(option) => {
                  const current = field.value || [];
                  form.setValue(
                    "food_items",
                    current.filter((item) => item.id !== option.id),
                    { shouldValidate: true }
                  );
                }}
                onAdd={handleAddFoodItem}
                placeholder="בחר פריטי מזון"
                emptyText="לא נמצאו תוצאות"
                addNewText="הוסף פריט מזון חדש"
                multiple
              />
            </FormControl>
            <FormMessage className="text-xs" />
          </FormItem>
        )}
      />
    </div>
  );
}
