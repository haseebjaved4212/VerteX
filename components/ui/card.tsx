import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Props for {@link Card} and {@link CardFooter}. */
interface CardProps {
  /** Content rendered inside the card container. */
  children: ReactNode;
  /** Optional CSS classes merged onto the container. */
  className?: string;
}

/**
 * Shared card surface: white, 1px neutral border, 16px radius, sm shadow.
 *
 * @param props - Card children and optional styling classes.
 * @returns A flex-column card container `<div>`.
 */
export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-lg border border-neutral-200 bg-surface p-5 shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Meta row pinned to the bottom of a card, separated from the body.
 *
 * @param props - Footer children and optional styling classes.
 * @returns A bottom-aligned flex footer `<div>`.
 */
export function CardFooter({ children, className }: CardProps) {
  return (
    <div className={cn("mt-auto flex items-center justify-between gap-4 pt-5", className)}>
      {children}
    </div>
  );
}
