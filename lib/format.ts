/** Display formatting for values Sanity stores raw (seconds, counts, enum slugs). */

/**
 * Formats a duration in seconds as hours and minutes (e.g. `66240` → `"18h 24m"`, `2700` → `"45m"`).
 *
 * @param seconds - Duration in seconds.
 * @returns Formatted duration string, or `null` when empty or non-positive.
 */
export function formatDuration(seconds: number | null | undefined) {
  if (!seconds || seconds <= 0) return null;

  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (!hours) return `${minutes}m`;
  if (!minutes) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/**
 * Formats a playback offset in seconds as `m:ss` or `h:mm:ss` (e.g. `765` → `"12:45"`, `5280` → `"1:28:00"`).
 * Used for matched video moments.
 *
 * @param seconds - Playback offset in seconds (negative values are clamped to `0`).
 * @returns Formatted timestamp string.
 */
export function formatTimestamp(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (value: number) => `${value}`.padStart(2, "0");

  return hours ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${minutes}:${pad(secs)}`;
}

/**
 * Formats a numeric count with compact `k` notation at 1,000+ (e.g. `2100` → `"2.1k"`, `950` → `"950"`).
 *
 * @param value - Raw count value.
 * @returns Formatted count string, or `null` when nullish.
 */
export function formatCount(value: number | null | undefined) {
  if (value === null || value === undefined) return null;
  if (value < 1000) return `${value}`;

  const thousands = value / 1000;
  const rounded = thousands >= 10 ? Math.round(thousands) : Math.round(thousands * 10) / 10;
  return `${rounded}k`;
}

/**
 * Capitalizes a difficulty level slug for display (e.g. `"intermediate"` → `"Intermediate"`).
 *
 * @param level - Raw level string from Sanity.
 * @returns Capitalized level label, or `null` when empty.
 */
export function formatLevel(level: string | null | undefined) {
  if (!level) return null;
  return level.charAt(0).toUpperCase() + level.slice(1);
}

/**
 * Formats a count alongside its singular or plural noun (e.g. `1 item`, `3 items`).
 *
 * @param count - Numeric count.
 * @param singular - Singular noun form.
 * @param plural - Optional irregular plural form; defaults to `${singular}s`.
 * @returns Formatted count-and-label string.
 */
export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * The "5.1" label. Both indexes are zero-based array positions — numbering is derived from order,
 * never stored (AGENTS.md §7).
 *
 * @param moduleIndex - Zero-based index of the module in the course.
 * @param lessonIndex - Zero-based index of the lesson in the module.
 * @returns One-based positional label formatted as `"<module>.<lesson>"`.
 */
export function lessonLabel(moduleIndex: number, lessonIndex: number) {
  return `${moduleIndex + 1}.${lessonIndex + 1}`;
}
