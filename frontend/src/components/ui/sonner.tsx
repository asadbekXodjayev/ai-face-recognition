import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast glass glass-cyan group-[.toaster]:bg-void/90 group-[.toaster]:font-mono group-[.toaster]:text-sm group-[.toaster]:text-slate-100 group-[.toaster]:border-border group-[.toaster]:shadow-glow",
          description: "group-[.toast]:text-muted",
          actionButton:
            "group-[.toast]:bg-cyan/15 group-[.toast]:text-cyan group-[.toast]:border group-[.toast]:border-cyan/30 group-[.toast]:font-mono group-[.toast]:uppercase group-[.toast]:tracking-wide",
          cancelButton:
            "group-[.toast]:bg-white/5 group-[.toast]:text-muted group-[.toast]:font-mono",
          success: "group-[.toaster]:text-signal-ok",
          error: "group-[.toaster]:text-signal-danger",
          warning: "group-[.toaster]:text-signal-warn",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
