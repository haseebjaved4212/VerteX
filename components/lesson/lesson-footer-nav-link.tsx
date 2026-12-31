"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import posthog from "posthog-js";

import { ANALYTICS_EVENTS } from "@/lib/analytics/events";

/** Props for {@link LessonFooterNavLink}. */
interface LessonFooterNavLinkProps {
  /** Target lesson URL. */
  href: string;
  /** Slug of the lesson the learner is navigating away from. */
  fromLessonSlug: string;
  /** Slug of the destination lesson. */
  toLessonSlug: string;
  /** Direction of traversal through the curriculum. */
  direction: "next" | "previous";
  /** Optional CSS classes merged onto the link element. */
  className?: string;
  /** Visible link label and icon content. */
  children: ReactNode;
}

/**
 * The footer's Next / Previous link. It exists only so the move through the curriculum is captured —
 * the nav itself stays a server component.
 *
 * @param props - Navigation metadata, styling classes, and link children.
 * @returns A Next.js `<Link>` that captures `lesson_navigated` on click.
 */
export function LessonFooterNavLink({
  href,
  fromLessonSlug,
  toLessonSlug,
  direction,
  className,
  children,
}: LessonFooterNavLinkProps) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() =>
        posthog.capture(ANALYTICS_EVENTS.lessonNavigated, {
          from_lesson_slug: fromLessonSlug,
          to_lesson_slug: toLessonSlug,
          direction,
        })
      }
    >
      {children}
    </Link>
  );
}
