"use client";

import * as React from "react";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Option } from "@/types";

interface DynamicComboboxProps {
  options: Option[];
  selected: Option[];
  onSelect: (option: Option) => void;
  onRemove: (option: Option) => void;
  onAdd?: (name: string) => void;
  placeholder: string;
  emptyText: string;
  addNewText: string;
  multiple?: boolean;
  allowCustom?: boolean; // New prop
}

export function DynamicCombobox({
  options,
  selected,
  onSelect,
  onRemove,
  onAdd,
  placeholder,
  emptyText,
  addNewText,
  multiple = false,
  allowCustom = true, // Default to true for backward compatibility
}: DynamicComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [newItemName, setNewItemName] = React.useState("");
  const [search, setSearch] = React.useState("");
  const fieldId = React.useId();

  const filteredOptions = options.filter((option) => option.name.toLowerCase().includes(search.toLowerCase()));

  const handleSelect = (option: Option) => {
    if (multiple) {
      if (selected.some((item) => item.id === option.id)) {
        onRemove(option);
      } else {
        onSelect(option);
      }
    } else {
      onSelect(option);
      setOpen(false);
    }
  };

  const handleAddNew = () => {
    const valueToAdd = newItemName.trim() || search.trim();
    if (valueToAdd && onAdd) {
      onAdd(valueToAdd);
      setNewItemName("");
      setDialogOpen(false);
      setSearch("");
      setOpen(true);
    }
  };

  const showAddNew =
    allowCustom && search && !filteredOptions.some((option) => option.name.toLowerCase() === search.toLowerCase());

  const triggerLabel = multiple ? `${selected.length} נבחרו` : selected[0]?.name || placeholder;
  const hasValue = multiple ? selected.length > 0 : !!selected[0]?.name;

  return (
    <div className="flex flex-col gap-2.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "h-11 w-full justify-between gap-2 rounded-lg border-input bg-surface px-3.5 text-start text-sm font-normal hover:border-ink-3/60 hover:bg-surface focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/15 focus-visible:ring-offset-0 active:translate-y-0 data-[state=open]:border-primary data-[state=open]:ring-[3px] data-[state=open]:ring-primary/15",
              hasValue ? "text-ink" : "text-ink-3"
            )}
          >
            <span className="truncate">{triggerLabel}</span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[14rem] p-0" align="end">
          <Command>
            <CommandInput placeholder={placeholder} value={search} onValueChange={setSearch} className="text-start" />
            <CommandList>
              <CommandEmpty className={cn(showAddNew ? "p-1" : "px-3 py-6 text-center text-sm text-ink-3")}>
                {showAddNew ? (
                  <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <Button
                      variant="ghost"
                      className="min-h-10 w-full justify-start gap-2 px-2.5 text-start font-medium text-primary hover:bg-primary-tint hover:text-primary"
                      onClick={() => setDialogOpen(true)}
                      dir="rtl"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span className="truncate">הוסף &quot;{search}&quot;</span>
                    </Button>
                    <DialogContent className="max-h-[90dvh] overflow-y-auto" dir="rtl">
                      <DialogHeader className="pe-8">
                        <DialogTitle>הוספת פריט חדש</DialogTitle>
                        <DialogDescription>האם אתה בטוח שברצונך להוסיף את הפריט החדש?</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-2 py-2">
                        <Label htmlFor={`${fieldId}-search-name`}>שם</Label>
                        <Input
                          id={`${fieldId}-search-name`}
                          value={newItemName || search}
                          onChange={(e) => setNewItemName(e.target.value)}
                          className="text-start"
                        />
                      </div>
                      <DialogFooter>
                        <Button onClick={handleAddNew} disabled={!newItemName.trim() && !search.trim()}>
                          הוסף
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                ) : (
                  emptyText
                )}
              </CommandEmpty>
              <CommandGroup>
                {filteredOptions.map((option) => {
                  const isSelected = selected.some((item) => item.id === option.id);
                  return (
                    <CommandItem
                      key={option.id}
                      value={option.name}
                      onSelect={() => handleSelect(option)}
                      className={cn(
                        "min-h-10 cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-start text-ink data-[selected='true']:bg-sunken data-[selected=true]:text-ink",
                        isSelected &&
                          "bg-primary-tint font-medium text-primary data-[selected='true']:bg-primary-tint data-[selected=true]:text-primary"
                      )}
                    >
                      <Check
                        className={cn("h-4 w-4 text-primary", isSelected ? "opacity-100" : "opacity-0")}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate">{option.name}</span>
                      {option.isCustom && (
                        <Badge variant="outline" className="ms-2 shrink-0">
                          מותאם אישית
                        </Badge>
                      )}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
              {allowCustom && addNewText && !showAddNew && (
                <>
                  <CommandSeparator className="bg-line" />
                  <CommandGroup>
                    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                      <CommandItem
                        onSelect={() => setDialogOpen(true)}
                        className="min-h-10 cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-start font-medium text-primary data-[selected='true']:bg-primary-tint data-[selected=true]:text-primary"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        {addNewText}
                      </CommandItem>
                      <DialogContent className="max-h-[90dvh] overflow-y-auto" dir="rtl">
                        <DialogHeader className="pe-8">
                          <DialogTitle>הוספת פריט חדש</DialogTitle>
                          <DialogDescription>הכנס את שם הפריט החדש שברצונך להוסיף</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-2 py-2">
                          <Label htmlFor={`${fieldId}-new-name`}>שם</Label>
                          <Input
                            id={`${fieldId}-new-name`}
                            value={newItemName}
                            onChange={(e) => setNewItemName(e.target.value)}
                            className="text-start"
                          />
                        </div>
                        <DialogFooter>
                          <Button onClick={handleAddNew} disabled={!newItemName.trim() && !search.trim()}>
                            הוסף
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {multiple && selected.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="פריטים שנבחרו">
          {selected.map((item) => (
            <li key={item.id}>
              <Badge variant="accent" className="h-8 gap-1 rounded-full pe-1 ps-3 text-sm font-medium">
                {item.name}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 rounded-full p-0 text-primary hover:bg-primary/15 hover:text-primary"
                  onClick={() => onRemove(item)}
                  aria-label={`הסרת ${item.name}`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
