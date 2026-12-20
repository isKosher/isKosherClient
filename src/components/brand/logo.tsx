import { cn } from "@/lib/utils";

const SEAL_PATH =
  "M24 4.3Q28.55 1.15 31.54 5.8Q36.94 4.63 37.93 10.07Q43.37 11.06 42.2 16.46Q46.85 19.45 43.7 24Q46.85 28.55 42.2 31.54Q43.37 36.94 37.93 37.93Q36.94 43.37 31.54 42.2Q28.55 46.85 24 43.7Q19.45 46.85 16.46 42.2Q11.06 43.37 10.07 37.93Q4.63 36.94 5.8 31.54Q1.15 28.55 4.3 24Q1.15 19.45 5.8 16.46Q4.63 11.06 10.07 10.07Q11.06 4.63 16.46 5.8Q19.45 1.15 24 4.3Z";

/**
 * The isKosher seal — a scalloped stamp (the shape language of a hechsher)
 * in midnight navy, with a gilt double ring and an ivory check mark.
 * Decorative by default; pass `title` to expose it.
 */
export function SealMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("h-8 w-8 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d={SEAL_PATH} fill="hsl(var(--primary))" />
      <circle cx="24" cy="24" r="14.5" fill="none" stroke="hsl(var(--gold-light))" strokeWidth="1.1" />
      <circle cx="24" cy="24" r="12.6" fill="none" stroke="hsl(var(--gold-light))" strokeWidth="0.5" opacity="0.7" />
      <path
        d="M17.6 24.4l4.3 4.3 8.6-9.1"
        fill="none"
        stroke="hsl(var(--primary-foreground))"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Seal + wordmark. The wordmark is Latin, so it is isolated as LTR.
 * `tone="inverse"` is for navy surfaces (footer).
 */
export function Logo({
  className,
  size = "md",
  tone = "default",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
  tone?: "default" | "inverse";
}) {
  const sizes = {
    sm: { seal: "h-7 w-7", text: "text-[1.35rem]" },
    md: { seal: "h-8 w-8", text: "text-[1.6rem]" },
    lg: { seal: "h-12 w-12", text: "text-[2.4rem]" },
  }[size];

  return (
    <span className={cn("inline-flex items-center gap-2", className)} dir="ltr">
      {/* On navy the seal inverts to gold with a navy check. */}
      <SealMark
        className={cn(
          sizes.seal,
          tone === "inverse" && "[&_circle]:stroke-primary [&_path:first-child]:fill-gold-light [&_path:last-child]:stroke-primary"
        )}
      />
      <span className={cn("font-display leading-none tracking-[-0.01em]", tone === "inverse" ? "text-primary-foreground" : "text-primary", sizes.text)}>
        <span className={cn("font-normal", tone === "inverse" ? "text-gold-light" : "text-gold-ink")}>is</span>
        <span className="font-bold">Kosher</span>
      </span>
    </span>
  );
}
