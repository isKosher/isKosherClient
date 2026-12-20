"use client";

import * as React from "react";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon } from "lucide-react";
import { DayButton, DayPicker, getDefaultClassNames } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  formatters,
  components,
  dir = "rtl",
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"];
}) {
  const defaultClassNames = getDefaultClassNames();
  const isRtl = dir === "rtl";

  return (
    <DayPicker
      dir={dir}
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      className={cn("bg-surface p-3 [--cell-size:2.5rem]", className)}
      formatters={{
        formatMonthDropdown: (date) => date.toLocaleString("default", { month: "short" }),
        ...formatters,
      }}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn("relative flex flex-col gap-4 md:flex-row", defaultClassNames.months),
        month: cn("flex w-full flex-col gap-3", defaultClassNames.month),
        nav: cn("absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1", defaultClassNames.nav),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-[--cell-size] select-none rounded-lg p-0 text-ink-2 aria-disabled:opacity-40",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-[--cell-size] select-none rounded-lg p-0 text-ink-2 aria-disabled:opacity-40",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-[--cell-size] w-full items-center justify-center px-[--cell-size]",
          defaultClassNames.month_caption
        ),
        dropdowns: cn(
          "flex h-[--cell-size] w-full items-center justify-center gap-1.5 text-sm font-medium",
          defaultClassNames.dropdowns
        ),
        dropdown_root: cn(
          "relative rounded-md border border-input bg-surface has-[:focus]:border-primary has-[:focus]:ring-[3px] has-[:focus]:ring-primary/15",
          defaultClassNames.dropdown_root
        ),
        dropdown: cn("absolute inset-0 opacity-0", defaultClassNames.dropdown),
        caption_label: cn(
          "select-none text-ink",
          captionLayout === "label"
            ? "font-display text-base font-semibold"
            : "flex h-8 items-center gap-1 rounded-md pe-1 ps-2 text-sm font-medium [&>svg]:size-3.5 [&>svg]:text-ink-3",
          defaultClassNames.caption_label
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 select-none rounded-md pb-1 text-[0.75rem] font-medium text-ink-3",
          defaultClassNames.weekday
        ),
        week: cn("mt-1 flex w-full", defaultClassNames.week),
        week_number_header: cn("w-[--cell-size] select-none", defaultClassNames.week_number_header),
        week_number: cn("select-none text-[0.75rem] text-ink-3", defaultClassNames.week_number),
        day: cn(
          "group/day relative aspect-square h-full w-full select-none p-0 text-center [&:first-child[data-selected=true]_button]:rounded-s-lg [&:last-child[data-selected=true]_button]:rounded-e-lg",
          defaultClassNames.day
        ),
        range_start: cn("rounded-s-lg bg-primary-tint", defaultClassNames.range_start),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn("rounded-e-lg bg-primary-tint", defaultClassNames.range_end),
        today: cn(
          "rounded-lg bg-gold-tint data-[selected=true]:rounded-none data-[selected=true]:bg-transparent [&>button]:font-semibold [&>button]:text-gold-ink",
          defaultClassNames.today
        ),
        outside: cn("[&>button]:text-ink-3/50", defaultClassNames.outside),
        disabled: cn("opacity-40 [&>button]:text-ink-3", defaultClassNames.disabled),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ className, rootRef, ...props }) => {
          return <div data-slot="calendar" ref={rootRef} className={cn(className)} {...props} />;
        },
        Chevron: ({ className, orientation, ...props }) => {
          // react-day-picker always reports "left" for previous and "right" for next.
          // In RTL the previous button sits on the right, so its arrow must point right (and vice versa).
          if (orientation === "left") {
            const Icon = isRtl ? ChevronRightIcon : ChevronLeftIcon;
            return <Icon aria-hidden="true" className={cn("size-4", className)} {...props} />;
          }

          if (orientation === "right") {
            const Icon = isRtl ? ChevronLeftIcon : ChevronRightIcon;
            return <Icon aria-hidden="true" className={cn("size-4", className)} {...props} />;
          }

          if (orientation === "up") {
            return <ChevronUpIcon aria-hidden="true" className={cn("size-4", className)} {...props} />;
          }

          return <ChevronDownIcon aria-hidden="true" className={cn("size-4", className)} {...props} />;
        },
        DayButton: CalendarDayButton,
        WeekNumber: ({ children, ...props }) => {
          return (
            <td {...props}>
              <div className="flex size-[--cell-size] items-center justify-center text-center">{children}</div>
            </td>
          );
        },
        ...components,
      }}
      {...props}
    />
  );
}

function CalendarDayButton({ className, day, modifiers, ...props }: React.ComponentProps<typeof DayButton>) {
  const defaultClassNames = getDefaultClassNames();

  const ref = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString()}
      data-selected-single={
        modifiers.selected && !modifiers.range_start && !modifiers.range_end && !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "flex aspect-square size-auto h-[--cell-size] w-full min-w-[--cell-size] flex-col gap-1 rounded-lg text-sm font-normal leading-none text-ink hover:bg-sunken hover:text-ink active:translate-y-0 [&>span]:text-xs [&>span]:opacity-70",
        "data-[selected-single=true]:bg-primary data-[selected-single=true]:font-semibold data-[selected-single=true]:text-primary-foreground data-[selected-single=true]:hover:bg-primary-hover data-[selected-single=true]:hover:text-primary-foreground",
        "data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-primary-tint data-[range-middle=true]:text-primary",
        "data-[range-start=true]:rounded-s-lg data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground",
        "data-[range-end=true]:rounded-e-lg data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground",
        "group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-primary/25",
        defaultClassNames.day,
        className
      )}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };
