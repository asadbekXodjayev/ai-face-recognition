import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors",
  {
    variants: {
      variant: {
        default: "border-cyan/30 bg-cyan/10 text-cyan shadow-glow",
        violet: "border-violet/30 bg-violet/10 text-violet shadow-glow-violet",
        success: "border-signal-ok/30 bg-signal-ok/10 text-signal-ok",
        outline: "border-border bg-transparent text-slate-200",
        muted: "border-border bg-white/5 text-muted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
