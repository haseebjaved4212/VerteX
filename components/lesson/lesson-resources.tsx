"use client";

import {
  Code2,
  ExternalLink,
  FileText,
  FolderGit2,
  type LucideIcon,
  Presentation,
} from "lucide-react";
import posthog from "posthog-js";

/** Supported resource categories for lesson attachments. */
type ResourceType = "code" | "link" | "pdf" | "repo" | "slides";

/** Single lesson resource entry fetched from Sanity. */
interface Resource {
  /** Sanity array key identifying the resource. */
  _key: string;
  /** Resource category used to pick an icon. */
  type: ResourceType | null;
  /** Display title of the resource card. */
  title: string | null;
  /** Short descriptive text explaining the resource. */
  description: string | null;
  /** Target URL; only `https://` URLs are rendered as links. */
  url: string | null;
}

/** Props for {@link LessonResources}. */
interface LessonResourcesProps {
  /** List of resources attached to the lesson. */
  resources: Resource[];
  /** Lesson slug attached to the `lesson_resource_clicked` analytics event. */
  lessonSlug: string;
}

/** Maps each resource category to its corresponding Lucide icon component. */
const icons: Record<ResourceType, LucideIcon> = {
  code: Code2,
  link: FileText,
  pdf: FileText,
  repo: FolderGit2,
  slides: Presentation,
};

/**
 * The resources grid. A separate card from `components/cards/resource-card.tsx`, which is the
 * search-result composition (type + size footer) and carries data a lesson resource does not have.
 *
 * @param props - Lesson resources list and parent lesson slug.
 * @returns The rendered resources `<section>`, or `null` when no valid HTTPS resources exist.
 */
export function LessonResources({ resources, lessonSlug }: LessonResourcesProps) {
  // Only https links are rendered — the URL comes from content.
  const linkable = resources.filter((resource) => resource.url?.startsWith("https://"));
  if (linkable.length === 0) return null;

  return (
    <section aria-labelledby="lesson-resources">
      <h2
        id="lesson-resources"
        className="font-display text-[20px] leading-7 font-bold text-neutral-900"
      >
        Resources
      </h2>

      <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {linkable.map((resource) => {
          const Icon = icons[resource.type ?? "link"] ?? FileText;

          return (
            <li key={resource._key}>
              <a
                href={resource.url as string}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  posthog.capture("lesson_resource_clicked", {
                    lesson_slug: lessonSlug,
                    resource_type: resource.type,
                    resource_title: resource.title,
                  })
                }
                className="flex h-full flex-col gap-3 rounded-md border border-canvas-line bg-canvas p-5 transition-colors hover:border-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
              >
                <span className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary-100 text-primary-500">
                    <Icon className="size-4" strokeWidth={2} aria-hidden />
                  </span>
                  <span className="min-w-0 text-[14px] leading-5 font-medium text-neutral-900">
                    {resource.title}
                  </span>
                </span>

                <span className="flex items-end justify-between gap-3">
                  <span className="min-w-0 text-[13px] leading-5 text-neutral-500">
                    {resource.description}
                  </span>
                  <ExternalLink
                    className="size-4 shrink-0 text-neutral-500"
                    strokeWidth={2}
                    aria-hidden
                  />
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
