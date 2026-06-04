import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-mono text-xs uppercase tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan/60 focus-visible:ring-offset-2 focus-visible:ring-offset-void disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border border-cyan/30 bg-cyan/10 text-cyan shadow-glow hover:bg-cyan/20 hover:border-cyan/50 hover:shadow-[0_0_32px_-2px_rgba(0,245,255,0.6)]",
        outline:
          "border border-border bg-transparent text-slate-200 hover:bg-cyan/10 hover:text-cyan",
        ghost: "bg-transparent text-slate-200 hover:bg-white/5 hover:text-cyan",
        violet:
          "border border-violet/30 bg-violet/10 text-violet shadow-glow-violet hover:bg-violet/20 hover:border-violet/50 hover:shadow-[0_0_32px_-2px_rgba(191,90,242,0.6)]",
        destructive:
          "border border-signal-danger/30 bg-signal-danger/10 text-signal-danger hover:bg-signal-danger/20 hover:border-signal-danger/50",
        secondary:
          "border border-slate-600/40 bg-slate-700/30 text-slate-200 hover:bg-slate-700/50 hover:text-slate-100",
      },
      size: {
        sm: "h-8 px-3",
        default: "h-10 px-4 py-2",
        lg: "h-12 px-6 text-sm",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
