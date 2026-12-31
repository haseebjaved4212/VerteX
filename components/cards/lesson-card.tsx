import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardFooter } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Props for {@link LessonCard}. */
interface LessonCardProps {
  /** Lesson title displayed as the card heading. */
  title: string;
  /** Short description of the lesson topic. */
  description: string;
  /** Module label derived from order, e.g. "Module 5". */
  moduleLabel: string;
  /** Destination URL for opening the lesson page. */
  href: string;
  /** Optional CSS classes merged onto the card root. */
  className?: string;
}

/**
 * Compact card previewing a lesson match with a badge, summary, module label, and link.
 *
 * @param props - Lesson metadata, destination link, and styling classes.
 * @returns The rendered lesson card element.
 */
export function LessonCard({ title, description, moduleLabel, href, className }: LessonCardProps) {
  return (
    <Card className={cn("gap-3", className)}>
      <Badge variant="lesson">Lesson</Badge>
      <h3 className="text-heading-3 text-neutral-900">{title}</h3>
      <p className="text-body text-neutral-500">{description}</p>
      <CardFooter>
        <span className="text-small text-neutral-500">{moduleLabel}</span>
        <a
          href={href}
          className="inline-flex shrink-0 items-center gap-2 rounded-xs text-small font-medium text-primary-500 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        >
          View lesson
          <ExternalLink className="size-4" strokeWidth={2} aria-hidden />
        </a>
      </CardFooter>
    </Card>
  );
}
