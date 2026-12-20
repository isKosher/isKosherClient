import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-sunken text-ink-2",
        accent: "border-transparent bg-primary-tint text-primary",
        destructive: "border-transparent bg-expired-tint text-expired",
        outline: "border-line-strong bg-surface text-ink-2",
        meat: "border-transparent bg-meat-tint text-meat",
        dairy: "border-transparent bg-dairy-tint text-dairy",
        parve: "border-transparent bg-parve-tint text-parve",
        valid: "border-transparent bg-valid-tint text-valid",
        expired: "border-transparent bg-expired-tint text-expired",
        notice: "border-transparent bg-gold-tint text-gold-ink",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
