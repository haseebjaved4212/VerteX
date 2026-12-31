import type { LESSON_BY_SLUG_QUERY_RESULT } from "@/sanity.types";

/**
 * The curriculum shapes the lesson page derives from the parent course. Module and lesson numbers
 * come from array order (AGENTS.md §7), so nothing here reads a stored number.
 */

/** Non-null lesson payload returned by `LESSON_BY_SLUG_QUERY`. */
type Lesson = NonNullable<LESSON_BY_SLUG_QUERY_RESULT>;
/** Parent course shape embedded on a lesson query result. */
export type LessonCourse = NonNullable<Lesson["course"]>;
/** Embedded module entry inside a {@link LessonCourse}. */
export type CourseModule = NonNullable<LessonCourse["modules"]>[number];

/** Normalized lesson entry enriched with curriculum position and active state. */
export interface CurriculumLesson {
  /** Sanity document ID of the lesson. */
  _id: string;
  /** Lesson display title. */
  title: string | null;
  /** Lesson URL slug. */
  slug: string | null;
  /** Video runtime in seconds, or `null` if unset. */
  duration: number | null;
  /** "5.1", derived from order. */
  label: string;
  /** Zero-based index of the parent module. */
  moduleIndex: number;
  /** Whether this lesson matches the currently viewed lesson. */
  isCurrent: boolean;
}

/** Normalized module entry containing derived lesson items and active-module status. */
export interface CurriculumModule {
  /** Sanity array key identifying the module. */
  _key: string;
  /** Module display title. */
  title: string | null;
  /** Summed runtime of the module's lessons in seconds. */
  durationSeconds: number | null;
  /** Zero-based module order index. */
  index: number;
  /** Ordered lessons belonging to this module. */
  lessons: CurriculumLesson[];
  /** Whether the currently viewed lesson belongs to this module. */
  containsCurrentLesson: boolean;
}

/** Derived curriculum graph computed for a lesson page. */
export interface Curriculum {
  /** Ordered modules with normalized lessons. */
  modules: CurriculumModule[];
  /** Every lesson, flattened in curriculum order. */
  flat: CurriculumLesson[];
  /** Currently viewed lesson, or `null` if absent from the course. */
  current: CurriculumLesson | null;
  /** Module containing the current lesson, or `null` if none matched. */
  currentModule: CurriculumModule | null;
  /** Immediately preceding lesson in course order, or `null` for the first lesson. */
  previous: CurriculumLesson | null;
  /** Immediately following lesson in course order, or `null` for the last lesson. */
  next: CurriculumLesson | null;
}

/**
 * Transforms raw course module data into a normalized curriculum structure with derived
 * numbering labels (`"module.lesson"`), active flags, and previous/next lesson pointers.
 *
 * @param modules - Raw ordered modules array from Sanity.
 * @param currentLessonId - Sanity document `_id` of the lesson currently open.
 * @returns The computed {@link Curriculum} view model.
 */
export function buildCurriculum(
  modules: CourseModule[] | null | undefined,
  currentLessonId: string,
): Curriculum {
  const built: CurriculumModule[] = (modules ?? []).map((module, moduleIndex) => {
    const lessons: CurriculumLesson[] = (module.lessons ?? []).map((lesson, lessonIndex) => ({
      _id: lesson._id,
      title: lesson.title,
      slug: lesson.slug,
      duration: lesson.duration,
      label: `${moduleIndex + 1}.${lessonIndex + 1}`,
      moduleIndex,
      isCurrent: lesson._id === currentLessonId,
    }));

    return {
      _key: module._key,
      title: module.title,
      durationSeconds: module.durationSeconds,
      index: moduleIndex,
      lessons,
      containsCurrentLesson: lessons.some((lesson) => lesson.isCurrent),
    };
  });

  const flat = built.flatMap((module) => module.lessons);
  const currentIndex = flat.findIndex((lesson) => lesson.isCurrent);

  return {
    modules: built,
    flat,
    current: currentIndex >= 0 ? flat[currentIndex] : null,
    currentModule: built.find((module) => module.containsCurrentLesson) ?? null,
    previous: currentIndex > 0 ? flat[currentIndex - 1] : null,
    next: currentIndex >= 0 && currentIndex < flat.length - 1 ? flat[currentIndex + 1] : null,
  };
}
