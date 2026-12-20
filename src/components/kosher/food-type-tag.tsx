import { cn } from "@/lib/utils";
import { foodCategory } from "@/lib/kosher";

const STYLES = {
  meat: "bg-meat-tint text-meat",
  dairy: "bg-dairy-tint text-dairy",
  parve: "bg-parve-tint text-parve",
  none: "bg-sunken text-ink-2",
} as const;

const DOTS = {
  meat: "bg-meat",
  dairy: "bg-dairy",
  parve: "bg-parve",
  none: "bg-ink-3",
} as const;

/** Meat / dairy / parve tag — color is always paired with the text label. */
export function FoodTypeTag({ type, size = "sm", className }: { type: string; size?: "sm" | "md"; className?: string }) {
  const { key, label } = foodCategory(type);
  const k = key ?? "none";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium",
        size === "sm" ? "h-6 px-2.5 text-xs" : "h-8 px-3 text-sm",
        STYLES[k],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOTS[k])} aria-hidden />
      {label}
    </span>
  );
}
