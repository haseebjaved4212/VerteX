import type { ComponentPropsWithoutRef } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** Size presets supported by {@link SearchInput}. */
export type SearchInputSize = "md" | "lg";

/** Props for {@link SearchInput}. */
interface SearchInputProps extends Omit<ComponentPropsWithoutRef<"input">, "className" | "type" | "size"> {
  /** Accessible label; visually hidden by default. */
  label?: string;
  /** Keyboard hint shown on the right, e.g. "⌘ K". Pass null to hide it. */
  shortcut?: string | null;
  /** `lg` is the hero field: taller, roomier, larger placeholder. */
  size?: SearchInputSize;
  /** Optional CSS classes merged onto the outer wrapper. */
  className?: string;
}

/** Outer field height, spacing, and padding classes keyed by {@link SearchInputSize}. */
const fields: Record<SearchInputSize, string> = {
  md: "h-11 gap-3 px-4",
  lg: "h-16 gap-4 px-6 sm:h-[88px] sm:gap-5 sm:px-10",
};

/** Magnifying glass icon dimensions keyed by {@link SearchInputSize}. */
const icons: Record<SearchInputSize, string> = {
  md: "size-5",
  lg: "size-6",
};

/** Input font-size classes keyed by {@link SearchInputSize}. */
const inputs: Record<SearchInputSize, string> = {
  md: "text-body",
  lg: "text-body-lg sm:text-[18px]",
};

/**
 * Styled search text input with an icon, visually hidden label, and optional keyboard shortcut badge.
 *
 * @param props - Search input configuration plus native `<input>` attributes.
 * @returns The rendered search field container.
 */
export function SearchInput({
  id = "search",
  label = "Search",
  placeholder = "Search anything...",
  shortcut = "⌘ K",
  size = "md",
  className,
  ...props
}: SearchInputProps) {
  return (
    <div className={cn("w-full", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div
        className={cn(
          "flex items-center rounded-md border border-neutral-200 bg-surface focus-within:border-primary-400",
          fields[size],
        )}
      >
        <Search
          className={cn("shrink-0 text-neutral-900", icons[size])}
          strokeWidth={2}
          aria-hidden
        />
        <input
          id={id}
          type="search"
          placeholder={placeholder}
          className={cn(
            "min-w-0 flex-1 bg-transparent text-neutral-900 placeholder:text-neutral-500 focus:outline-none",
            inputs[size],
          )}
          {...props}
        />
        {shortcut && (
          <kbd
            className={cn(
              "hidden shrink-0 rounded-xs border border-neutral-200 font-sans text-neutral-700 sm:block",
              size === "lg" ? "px-3 py-2 text-[14px] leading-5" : "px-2 py-1 text-[12px] leading-4",
            )}
          >
            {shortcut}
          </kbd>
        )}
      </div>
    </div>
  );
}
