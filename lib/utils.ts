import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Conditionally joins class names with `clsx` and resolves Tailwind utility conflicts via `tailwind-merge`.
 *
 * @param inputs - Class values (strings, arrays, objects, or falsy entries).
 * @returns A single merged class string.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
