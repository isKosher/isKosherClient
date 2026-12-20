"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, ChevronDown } from "lucide-react";
import { format } from "date-fns";
import { he } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  value?: Date | null;
  onChange: (date: Date | undefined) => void;
  disabled?: (date: Date) => boolean;
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  dir?: "rtl" | "ltr";
  showIcons?: boolean;
  variant?: "default" | "modern";
}

/** Trigger styled like <Input />: h-11, hairline input border, navy focus ring. */
const triggerBase =
  "group h-11 w-full gap-2 rounded-lg border border-input bg-surface px-3.5 text-start text-sm font-normal text-ink shadow-none hover:border-ink-3/60 hover:bg-surface hover:text-ink focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/15 focus-visible:ring-offset-0 active:translate-y-0 data-[state=open]:border-primary data-[state=open]:ring-[3px] data-[state=open]:ring-primary/15";

export function DatePicker({
  value,
  onChange,
  disabled,
  placeholder = "בחר תאריך",
  className,
  buttonClassName,
  dir = "rtl",
  showIcons = true,
  variant = "modern",
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const formatDate = (date: Date | null): string => {
    if (!date) return "";
    return format(date, "dd/MM/yyyy", { locale: he });
  };

  const handleSelect = (date: Date | undefined) => {
    onChange(date);
    setIsOpen(false);
  };

  if (variant === "default") {
    return (
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(triggerBase, "justify-start", !value && "text-ink-3", buttonClassName)}
          >
            <CalendarIcon className="h-4 w-4 text-ink-3" aria-hidden="true" />
            {value ? (
              <span dir="ltr" className="ltr-nums">
                {formatDate(value)}
              </span>
            ) : (
              <span>{placeholder}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="z-50 w-auto overflow-hidden p-0"
          align="start"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Calendar
              mode="single"
              selected={value || undefined}
              onSelect={handleSelect}
              disabled={disabled}
              initialFocus
              locale={he}
              dir={dir}
            />
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(triggerBase, "justify-between md:w-[280px]", buttonClassName)}
          >
            <span className="flex min-w-0 items-center gap-2">
              {showIcons && <CalendarIcon className="h-4 w-4 text-ink-3" aria-hidden="true" />}
              {value ? (
                <span dir="ltr" className="ltr-nums font-medium text-ink">
                  {formatDate(value)}
                </span>
              ) : (
                <span className="truncate text-ink-3">{placeholder}</span>
              )}
            </span>
            <ChevronDown
              className="h-4 w-4 text-ink-3 transition-transform duration-200 group-data-[state=open]:rotate-180"
              aria-hidden="true"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="z-[9999] w-auto overflow-hidden p-0"
          align="end"
          sideOffset={8}
          side="bottom"
          avoidCollisions={true}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <div
            className="relative z-[9999] overflow-hidden bg-surface"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <CalendarIcon className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="text-sm font-semibold text-ink">בחירת תאריך</span>
            </div>
            <div className="px-1 pb-1" onMouseDown={(e) => e.stopPropagation()}>
              <Calendar
                mode="single"
                selected={value || undefined}
                onSelect={handleSelect}
                disabled={disabled}
                initialFocus
                locale={he}
                dir={dir}
                weekStartsOn={0}
                showOutsideDays={true}
                fixedWeeks
              />
            </div>
            <div className="border-t border-line bg-paper px-4 py-2.5 text-center text-xs text-ink-3">
              לחצו על התאריך הרצוי כדי לבחור אותו
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
