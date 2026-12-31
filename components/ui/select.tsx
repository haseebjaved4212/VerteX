import type { ComponentPropsWithoutRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Option item rendered inside {@link Select}. */
interface SelectOption {
  /** Submitted/controlled option value. */
  value: string;
  /** Visible option text. */
  label: string;
}

/** Props for {@link Select}. */
interface SelectProps extends Omit<ComponentPropsWithoutRef<"select">, "className" | "children"> {
  /** Available choices rendered as `<option>` elements. */
  options: SelectOption[];
  /** Accessible label; visually hidden by default. */
  label?: string;
  /** Optional CSS classes merged onto the outer wrapper. */
  className?: string;
}

/**
 * Native `<select>` styled with a custom chevron icon and screen-reader-only label.
 *
 * @param props - Options list, accessible label, classes, and native `<select>` attributes.
 * @returns The rendered select dropdown wrapper.
 */
export function Select({ id = "select", label = "Sort by", options, className, ...props }: SelectProps) {
  return (
    <div className={cn("relative w-full", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        className="h-11 w-full appearance-none rounded-md border border-neutral-200 bg-surface px-4 pr-10 text-body text-neutral-900 focus:border-primary-400 focus:outline-none"
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-neutral-900"
        strokeWidth={2}
        aria-hidden
      />
    </div>
  );
}
