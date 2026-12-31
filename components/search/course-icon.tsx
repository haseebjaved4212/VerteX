import Image from "next/image";
import { urlFor } from "@/sanity/lib/image";
import { cn } from "@/lib/utils";

/** Props for {@link CourseIcon}. */
interface CourseIconProps {
  /** Sanity asset ref for the course cover. Falls back to an initial tile when absent. */
  iconRef: string | null;
  /** Course title whose first character is used for the fallback initial tile. */
  courseTitle: string;
  /** Optional CSS classes merged onto the tile element. */
  className?: string;
}

/**
 * The small square course tile shown beside the course name on every search result.
 *
 * @param props - Cover image reference, fallback title, and optional classes.
 * @returns Either a cropped Sanity image or a dark initial tile.
 */
export function CourseIcon({ iconRef, courseTitle, className }: CourseIconProps) {
  const classes = cn("size-6 shrink-0 overflow-hidden rounded-[6px]", className);

  if (!iconRef) {
    return (
      <span
        aria-hidden
        className={cn(
          classes,
          "flex items-center justify-center bg-neutral-900 font-display text-[13px] leading-none font-bold text-white",
        )}
      >
        {courseTitle.charAt(0)}
      </span>
    );
  }

  return (
    <Image
      src={urlFor(iconRef).width(96).height(96).fit("crop").url()}
      alt=""
      width={48}
      height={48}
      className={cn(classes, "object-cover")}
    />
  );
}
