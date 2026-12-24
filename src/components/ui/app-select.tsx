import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type AppSelectOption = { value: string; label: React.ReactNode };

/**
 * Select aplikasi berbasis shadcn/Radix — pengganti <select> native.
 * API sengaja mirip select native (value + onValueChange + options)
 * supaya pemakaian lama mudah dimigrasikan dan konsisten di semua form.
 */
export function AppSelect({
  value,
  onValueChange,
  options,
  placeholder,
  className,
  ariaLabel,
  disabled,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: AppSelectOption[];
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  return (
    <Select value={value || undefined} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger className={className} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.filter((o) => o.value !== "").map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
