"use client";

import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { useState } from "react";
import { FormData } from "@/lib/schemaCreateBusiness";

export function Step1BusinessDetails() {
  const form = useFormContext<FormData>();
  const [descriptionLength, setDescriptionLength] = useState(0);

  if (!form) {
    return null;
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-display text-xl font-semibold text-ink md:text-2xl">פרטי העסק</h2>
        <p className="text-sm text-ink-3">השם, הטלפון והתיאור שיוצגו בדף העסק.</p>
      </header>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="business_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>שם העסק</FormLabel>
              <FormControl>
                <Input placeholder="הכנס את שם העסק" {...field} />
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="business_phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>טלפון העסק</FormLabel>
              <FormControl>
                <Input
                  dir="ltr"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="הכנס את מספר הטלפון"
                  {...field}
                  className="ltr-nums text-end"
                />
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="business_details"
        render={({ field }) => (
          <FormItem>
            <FormLabel>תיאור העסק</FormLabel>
            <div className="relative">
              <FormControl>
                <Textarea
                  placeholder="הכנס פרטים על העסק"
                  {...field}
                  className="min-h-[120px] resize-y pb-8"
                  onChange={(e) => {
                    field.onChange(e);
                    setDescriptionLength(e.target.value.length);
                  }}
                  maxLength={500}
                />
              </FormControl>
              <span className="ltr-nums pointer-events-none absolute bottom-2.5 end-3 text-xs text-ink-3">
                {descriptionLength}/500
              </span>
            </div>
            <FormMessage className="text-xs" />
          </FormItem>
        )}
      />
    </div>
  );
}
