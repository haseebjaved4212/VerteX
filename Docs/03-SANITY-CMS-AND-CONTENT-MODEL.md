![03. Sanity CMS — Content Model, GROQ & TypeGen](../public/readme/docs/03-sanity-cms.jpg)

# 03. Sanity CMS and Content Model

VerteX stores all course catalog, curriculum, instructor, and video intelligence data in a private Sanity dataset. The schema is defined in `studio/schemaTypes/` and registered in `studio/schemaTypes/index.ts`.

## 1. Document Types

### `course` (`studio/schemaTypes/documents/course.ts`)

Organized into three Studio field groups: `overview`, `marketing`, and `curriculum`.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `title` | `string` | Required. |
| `slug` | `slug` | Required, generated from `title`, max 96 chars. |
| `summary` | `text` | Required, max 200 chars. Shown on course cards. |
| `coverImage` | `image` | Required, `hotspot: true`, requires `alt` string. |
| `instructor` | `reference` -> `instructor` | Required. |
| `category` | `reference` -> `category` | Required. |
| `level` | `string` | Required radio: `beginner`, `intermediate`, or `advanced`. |
| `price` | `number` | Required, min 0 (USD; `0` = free). |
| `popular` | `boolean` | Default `false`. Controls catalog sort priority and badge. |
| `studentCount` | `number` | Display-only non-negative integer. |
| `learningOutcomes` | `array` of `learningOutcome` | Max 6 items. |
| `modules` | `array` of `module` | Required, min 1. Order determines module numbering. |

### `lesson` (`studio/schemaTypes/documents/lesson.ts`)

Organized into `content`, `video`, and `extras` groups. Lessons do **not** store a parent course reference or a lesson number.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `title` | `string` | Required. |
| `slug` | `slug` | Required, globally unique (seeded lessons prefix with course slug). |
| `videoUrl` | `url` | Required HTTPS URL restricted to YouTube (`youtube.com`, `www.youtube.com`, `youtu.be`), Vimeo (`vimeo.com`, `player.vimeo.com`), or Bunny Stream (`iframe.mediadelivery.net`, `video.bunnycdn.com`). |
| `thumbnail` | `image` | Required, `hotspot: true`, requires `alt`. |
| `duration` | `number` | Required positive integer in seconds. |
| `freePreview` | `boolean` | Display badge only, not access control. |
| `studentCount` | `number` | Display-only non-negative integer. |
| `notes` | `blockContent` | Portable Text lesson notes. The first normal paragraph serves as the lesson summary. |
| `keyPoints` | `array` of `string` | Max 6 items ("In this lesson you will"). |
| `proTip` | `text` | Max 280 chars. |
| `resources` | `array` of `resource` | Attached links, PDFs, repos, code samples, or slides. |

### `instructor` (`studio/schemaTypes/documents/instructor.ts`)

- `name` (required string), `slug` (required), `photo` (required image with `alt`), `expertise` (1 to 8 unique tag strings), `bio` (required `blockContent`).

### `category` (`studio/schemaTypes/documents/category.ts`)

- `title` (required string), `slug` (required), `description` (required text, max 200 chars).

### `video` (`studio/schemaTypes/documents/video.ts`)

Marked `readOnly: true` in the Studio. Built exclusively by `studio/scripts/ingest/` as an internal search lookup table (never surfaced as a standalone result).

| Field | Type | Notes |
| :--- | :--- | :--- |
| `videoId` | `string` | Provider-side video ID (for Bunny: `<libraryId>/<videoId>`). |
| `url` | `url` | HTTPS URL matching `lesson.videoUrl`. |
| `provider` | `string` | `youtube`, `vimeo`, or `bunny`. |
| `chapters` | `array` of `videoChapter` | Optional table of contents (`startSeconds`, `label`). |
| `chunks` | `array` of `videoChunk` | Required, min 1. Short timestamped transcript segments (`startSeconds`, `text`). |
| `ingestedAt` | `datetime` | Timestamp when the ingestion script last fetched this video. |

## 2. Reusable Object Types (`studio/schemaTypes/objects/`)

- **`module`**: Embedded inside `course.modules`. Holds `title`, optional `summary` (max 240 chars), and `lessons` (unique array of references to `lesson` documents, min 1).
- **`learningOutcome`**: Constrained `icon` enum (`sparkles`, `layers`, `code`, `rocket`, `shield`, `gauge`, `puzzle`, `workflow` matching Lucide icons in `components/course/learning-outcomes.tsx`), `title` (max 60), `description` (max 160).
- **`resource`**: `type` (`pdf`, `link`, `repo`, `code`, `slides`), `title`, optional `description` (max 160), and `url` (`http://` or `https://`).
- **`blockContent`**: Shared Portable Text array supporting `normal`, `h2`, `h3`, `h4`, `blockquote`, `bullet`/`number` lists, `strong`/`em`/`code` marks, `link` annotations, and `image` blocks with required `alt` and optional `caption`.
- **`videoChapter`** and **`videoChunk`**: Timestamped objects using `timecode.ts` (`mm:ss` or `h:mm:ss`) for Studio preview titles.

## 3. Core Data Modeling Patterns

### Reverse-Reference Parent Lookup

Because courses reference lessons inside `modules[].lessons[]`, lessons do not store a back-pointer to their course. Both `LESSON_BY_SLUG_QUERY` and `LESSONS_BY_IDS_QUERY` derive the parent course via GROQ reverse reference:

```groq
"course": *[_type == "course" && references(^._id)][0]{ ... }
```

This guarantees a single source of truth for curriculum membership and prevents circular updates when reorganizing modules.

### Derived Aggregates and Positional Numbering

- **No stored counts or durations on courses/modules**: `COURSES_LIST_QUERY` and `COURSE_BY_SLUG_QUERY` compute `moduleCount`, `lessonCount`, and `durationSeconds` (`math::sum(modules[].lessons[]->duration)`) on the fly.
- **No stored module or lesson numbers**: Labels like `Module 2` or `Lesson 2.3` are computed from array indices by `lessonLabel(moduleIndex, lessonIndex)` in `lib/format.ts` and `buildCurriculum()` in `components/lesson/lesson-curriculum.ts`.

## 4. GROQ Queries and TypeGen Workflow

All queries live in `sanity/lib/queries.ts` using `defineQuery(...)`:

| Query Name | Consumers | Purpose |
| :--- | :--- | :--- |
| `COURSES_LIST_QUERY` | `app/page.tsx`, `app/courses/page.tsx` | Popular-first, then alphabetical course catalog without Portable Text bodies. |
| `COURSE_SLUGS_QUERY` | `app/courses/[slug]/page.tsx` | Static params for course routes. |
| `COURSE_BY_SLUG_QUERY` | `app/courses/[slug]/page.tsx` | Full course detail, outcomes, instructor detail, and nested modules/lessons. |
| `LESSON_SLUGS_QUERY` | `app/lessons/[slug]/page.tsx` | Static params for lesson routes. |
| `LESSON_BY_SLUG_QUERY` | `app/lessons/[slug]/page.tsx` | Full lesson notes, video metadata, resources, and reverse-referenced course curriculum. |
| `LESSONS_BY_IDS_QUERY` | `lib/search/ground.ts` | Server-side grounding query for AI search hits. |
| `INSTRUCTORS_LIST_QUERY` | Prepared in `queries.ts` | Instructor directory sorted by name with derived `courseCount`. |
| `INSTRUCTOR_BY_SLUG_QUERY` | Prepared in `queries.ts` | Instructor profile plus taught courses. |

Running `npm run typegen` inside `studio/` executes `sanity schemas extract && sanity typegen generate`. Configured in `studio/sanity.cli.ts`, it scans `../{app,components,lib,sanity}/**/*.{ts,tsx}`, generates `../sanity.types.ts`, and overloads `client.fetch` so every `sanityFetch()` call returns exact typed results automatically.
