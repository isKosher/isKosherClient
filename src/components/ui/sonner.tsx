"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      dir="rtl"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-xl group-[.toaster]:border-line group-[.toaster]:bg-surface group-[.toaster]:font-sans group-[.toaster]:text-ink group-[.toaster]:shadow-float",
          title: "group-[.toast]:font-semibold group-[.toast]:text-ink",
          description: "group-[.toast]:text-ink-3",
          actionButton:
            "group-[.toast]:rounded-md group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:hover:bg-primary-hover",
          cancelButton: "group-[.toast]:rounded-md group-[.toast]:bg-sunken group-[.toast]:text-ink-2",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
