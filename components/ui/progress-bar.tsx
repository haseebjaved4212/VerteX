import { cn } from "@/lib/utils";

/** Props for {@link ProgressBar}. */
interface ProgressBarProps {
  /** Completion percentage, 0–100. */
  value: number;
  /** Whether to show the numeric `"X% complete"` label beside the bar. */
  showLabel?: boolean;
  /** Optional CSS classes merged onto the wrapper element. */
  className?: string;
}

/**
 * Accessible horizontal progress bar clamping input values to the 0–100 range.
 *
 * @param props - Progress value, label visibility toggle, and optional classes.
 * @returns A progressbar indicator with optional completion text.
 */
export function ProgressBar({ value, showLabel = true, className }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Course progress"
        className="h-2 w-full overflow-hidden rounded-full bg-neutral-100"
      >
        <div
          className="h-full rounded-full bg-primary-500 transition-[width]"
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <span className="shrink-0 text-body text-neutral-500">
          <span className="font-semibold text-neutral-900">{clamped}%</span> complete
        </span>
      )}
    </div>
  );
}
