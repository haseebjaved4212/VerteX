"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import posthog from "posthog-js";

import { buttonClasses } from "@/components/ui/button";
import { ANALYTICS_EVENTS, type ResumeLocation } from "@/lib/analytics/events";

/** Props for {@link CourseResumeLink}. */
interface CourseResumeLinkProps {
  /** Destination lesson URL. */
  href: string;
  /** Slug of the course attached to the analytics event. */
  courseSlug: string;
  /** Which of the two identical "Continue Learning" affordances this is. */
  location: ResumeLocation;
  /** 0–100. Zero everywhere until a progress record exists (AGENTS.md §7). */
  percentComplete: number;
  /** Optional CSS classes merged into the button link classes. */
  className?: string;
}

/**
 * "Continue Learning" — the resume affordance, in both the places the design puts it. One event
 * name for one action, with `location` telling the two apart, so the resume rate stays readable.
 *
 * @param props - Destination URL, course slug, placement location, progress value, and classes.
 * @returns A styled Next.js `<Link>` that captures `course_resumed` on click.
 */
export function CourseResumeLink({
  href,
  courseSlug,
  location,
  percentComplete,
  className,
}: CourseResumeLinkProps) {
  return (
    <Link
      href={href}
      className={buttonClasses({ className })}
      onClick={() =>
        posthog.capture(ANALYTICS_EVENTS.courseResumed, {
          course_slug: courseSlug,
          location,
          percent_complete: percentComplete,
        })
      }
    >
      Continue Learning
      <ArrowRight className="size-5" strokeWidth={2} aria-hidden />
    </Link>
  );
}
