import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Supported visual style variants for {@link Badge}. */
export type BadgeVariant = "video" | "lesson" | "popular";

/** Tailwind class mappings keyed by {@link BadgeVariant}. */
const variants: Record<BadgeVariant, string> = {
  video: "bg-primary-100 text-primary-500 font-semibold",
  lesson: "bg-lesson-bg text-lesson-fg font-semibold",
  popular: "bg-primary-100 text-primary-500 font-semibold",
};

/** Props for {@link Badge}. */
interface BadgeProps {
  /** Visual badge variant. Defaults to `"video"`. */
  variant?: BadgeVariant;
  /** Label content rendered inside the badge. */
  children: ReactNode;
  /** Optional CSS classes merged onto the badge element. */
  className?: string;
}

/**
 * Compact uppercase status or category pill used across cards, headers, and search results.
 *
 * @param props - Variant style, label content, and optional classes.
 * @returns A styled inline badge span.
 */
export function Badge({ variant = "video", children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-[6px] px-2 py-1 text-[12px] leading-4 uppercase tracking-wider",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
