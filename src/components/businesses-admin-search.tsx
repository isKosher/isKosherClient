"use client";
import { useRef, useState, useEffect } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function BusinessesAdminSearch({
  value,
  onChange,
  placeholder = "חפש עסק...",
  className = "",
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open]);

  // Click outside to close
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div className={cn("relative flex items-center gap-1.5", className)} ref={wrapperRef} dir="rtl">
      <button
        className={cn(
          "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-ink-2 transition-colors",
          "hover:border-ink-3 hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          open ? "border-primary/40 bg-primary-tint text-primary" : "border-line-strong bg-surface"
        )}
        aria-label="חיפוש עסק"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        type="button"
        tabIndex={0}
      >
        <Search className="h-4 w-4" aria-hidden />
      </button>
      <div
        className={cn(
          "relative transition-[width,opacity,visibility] duration-300 ease-out motion-reduce:transition-none",
          open ? "visible w-32 opacity-100 sm:w-52 lg:w-36" : "invisible w-0 overflow-hidden opacity-0"
        )}
      >
        <Input
          ref={inputRef}
          type="text"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-10 rounded-lg pe-9"
          tabIndex={open ? 0 : -1}
        />
        <button
          className="absolute end-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-sunken hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          tabIndex={open ? 0 : -1}
          style={{ display: value.length ? "inline-flex" : "none" }}
          aria-label="נקה חיפוש"
          type="button"
          onClick={() => onChange({ target: { value: "" } } as any)}
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
