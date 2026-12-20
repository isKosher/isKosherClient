import React, { useId, useState } from "react";
import { Popover, PopoverTrigger, PopoverContent } from "@radix-ui/react-popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { Plus, X, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Option } from "@/types";

interface SelectWithAddProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  onAddCustom?: (name: string) => void;
  placeholder?: string;
  label?: string;
  allowCustom?: boolean;
  className?: string;
  selectedItems?: string[];
}

export default function SelectWithAdd({
  options = [],
  value,
  onChange,
  onAddCustom,
  placeholder = "בחר אפשרות",
  label,
  allowCustom = true,
  className = "",
  selectedItems = [],
}: SelectWithAddProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showAddInput, setShowAddInput] = useState(false);
  const [newOptionName, setNewOptionName] = useState("");
  const [error, setError] = useState("");
  const baseId = useId();
  const triggerId = `${baseId}-trigger`;
  const errorId = `${baseId}-error`;

  const selectedOption = options.find((opt) => opt.name === value);

  const handleSelect = (option: Option) => {
    if (selectedItems.includes(option.name)) {
      return;
    }

    onChange(option.name);
    setIsOpen(false);
    setError("");
  };

  const handleAddCustom = () => {
    const trimmedName = newOptionName.trim();

    if (!trimmedName) {
      setError("יש להזין שם");
      return;
    }

    if (trimmedName.length < 2) {
      setError("השם חייב להכיל לפחות 2 תווים");
      return;
    }

    const alreadyExists = options.some((opt) => opt.name.toLowerCase() === trimmedName.toLowerCase());

    if (alreadyExists) {
      setError("האפשרות כבר קיימת");
      return;
    }

    if (onAddCustom) {
      onAddCustom(trimmedName);
      setNewOptionName("");
      setShowAddInput(false);
      setIsOpen(false);
      setError("");
    }
  };

  const handleCancelAdd = () => {
    setNewOptionName("");
    setShowAddInput(false);
    setError("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddCustom();
    }
    if (e.key === "Escape") {
      handleCancelAdd();
    }
  };

  return (
    <div className={cn("relative", className)}>
      {label && (
        <label htmlFor={triggerId} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            id={triggerId}
            variant="outline"
            className="group h-11 w-full justify-between gap-2 rounded-lg border-input bg-surface px-3.5 text-start text-sm font-normal hover:border-ink-3/60 hover:bg-surface focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/15 focus-visible:ring-offset-0 active:translate-y-0 data-[state=open]:border-primary data-[state=open]:ring-[3px] data-[state=open]:ring-primary/15"
            onClick={() => setIsOpen(!isOpen)}
          >
            <span className={cn("truncate", selectedOption ? "text-ink" : "text-ink-3")}>
              {selectedOption ? selectedOption.name : placeholder}
            </span>
            <ChevronDown
              className={cn("h-4 w-4 shrink-0 text-ink-3 transition-transform duration-200", isOpen && "rotate-180")}
              aria-hidden="true"
            />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="z-50 w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-lg border border-line bg-surface p-0 text-ink shadow-float data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          align="start"
          side="bottom"
          sideOffset={4}
          avoidCollisions={false}
          sticky="always"
          dir="rtl"
        >
          <Command className="max-h-80 rounded-none bg-surface">
            <CommandInput
              placeholder="חפש אפשרות..."
              className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm text-ink outline-none placeholder:text-ink-3 disabled:cursor-not-allowed disabled:opacity-50"
            />

            <CommandList className="max-h-48 overflow-y-auto p-1">
              <CommandEmpty className="py-6 text-center text-sm text-ink-3">לא נמצאו תוצאות</CommandEmpty>

              {options.map((option) => {
                const isSelected = selectedItems.includes(option.name);
                const isCurrent = !isSelected && option.name === value;

                return (
                  <CommandItem
                    key={option.id}
                    onSelect={() => handleSelect(option)}
                    className={cn(
                      "relative flex min-h-10 items-center justify-between gap-2 rounded-md px-2.5 py-2",
                      isSelected
                        ? "cursor-not-allowed text-ink-3"
                        : "cursor-pointer text-ink data-[selected='true']:bg-sunken data-[selected=true]:text-ink",
                      isCurrent &&
                        "bg-primary-tint font-medium text-primary data-[selected='true']:bg-primary-tint data-[selected=true]:text-primary"
                    )}
                    disabled={isSelected}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                        {(isSelected || isCurrent) && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
                      </span>
                      <span className="truncate">{option.name}</span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {isSelected && (
                        <Badge variant="accent" className="rounded-full">
                          נבחר
                        </Badge>
                      )}
                      {option.isCustom && !isSelected && (
                        <Badge variant="outline" className="rounded-full">
                          מותאם אישית
                        </Badge>
                      )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandList>
          </Command>

          {allowCustom && (
            <div className="border-t border-line bg-paper">
              {showAddInput ? (
                <div className="space-y-2 p-3">
                  <div className="flex items-center gap-2">
                    <Input
                      value={newOptionName}
                      onChange={(e) => {
                        setNewOptionName(e.target.value);
                        setError("");
                      }}
                      placeholder="הזן אפשרות חדשה"
                      onKeyDown={handleKeyDown}
                      className="h-10"
                      aria-label="שם האפשרות החדשה"
                      aria-invalid={!!error}
                      aria-describedby={error ? errorId : undefined}
                      autoFocus
                    />
                    <Button type="button" onClick={handleAddCustom} disabled={!newOptionName.trim()} className="shrink-0">
                      הוסף
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={handleCancelAdd}
                      className="shrink-0"
                      aria-label="ביטול הוספה"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                  {error && (
                    <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
                      {error}
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full justify-center gap-2 font-medium text-primary hover:bg-primary-tint hover:text-primary"
                    onClick={() => setShowAddInput(true)}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    הוסף אפשרות חדשה
                  </Button>
                </div>
              )}
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
