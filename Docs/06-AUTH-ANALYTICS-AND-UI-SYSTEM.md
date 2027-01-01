![06. Auth & Analytics — Clerk, PostHog Telemetry & UI System](../public/readme/docs/06-auth-analytics.jpg)

# 06. Auth, Analytics, Video Playback, and UI System

This document details how authentication, telemetry, video embedding, and the design system work across the web application.

## 1. Authentication with Clerk

- **Provider**: `app/layout.tsx` wraps the entire React tree in `<ClerkProvider>`.
- **Middleware (`proxy.ts`)**: Runs `clerkMiddleware()` on all non-static routes, `/(api|trpc)(.*)`, and `/__clerk/:path*`.
- **Auth routes**: Dedicated catch-all pages live at `app/sign-in/[[...sign-in]]/page.tsx` and `app/sign-up/[[...sign-up]]/page.tsx`, matching `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in` and `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`.
- **Server identity resolution**: `app/api/search/route.ts` calls `await auth()` from `@clerk/nextjs/server` to obtain `userId` for authoritative PostHog analytics attribution.
- **Public browsing**: Currently, the home page, catalog, course detail pages, lesson pages, and search route are publicly accessible; `freePreview` on lessons is a UI badge rather than an access-control gate.

## 2. Product Analytics with PostHog

VerteX instruments both client-side and server-side product analytics while keeping secrets off the browser and avoiding ad-blocker drops.

### Client Initialization and Reverse Proxy

- `instrumentation-client.ts` initializes `posthog-js` when `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and `NEXT_PUBLIC_POSTHOG_HOST` are configured, with `api_host: "/ingest"`, `capture_exceptions: true`, and `disable_surveys: true`.
- `next.config.ts` rewrites `/ingest/*` to PostHog's EU ingestion endpoints (`https://eu.i.posthog.com` and `https://eu-assets.i.posthog.com`).
- `components/posthog/posthog-user-identifier.tsx` listens to Clerk's `useUser()` hook, calling `posthog.identify(user.id, { email, name })` on sign-in and `posthog.reset()` strictly on the signed-in to signed-out transition.

### Server-Side Telemetry (`lib/posthog-server.ts`)

- Instantiates a singleton `posthog-node` client with `flushAt: 1` and `flushInterval: 0`.
- Used in `app/api/search/route.ts` to capture `search_performed` and `search_failed` with `await posthog.flush()` before the serverless handler exits.
- Joins server search events to the browser session by passing `$session_id` from the client alongside the Clerk `userId` (when signed in) or client `distinctId` (when signed out).

### Tracked Event Catalog (`lib/analytics/events.ts`)

| Event Name | Emitter | Key Properties / Notes |
| :--- | :--- | :--- |
| `catalog_viewed` | `ViewTracker` on `/courses` | `course_count` |
| `course_viewed` | `ViewTracker` on `/courses/[slug]` | `course_slug`, `module_count`, `lesson_count`, `level` |
| `course_resumed` | `CourseResumeLink` | Triggered from `"hero"` or `"progress_bar"` CTA |
| `lesson_viewed` | `LessonViewTracker` | Fired when viewing a lesson page |
| `lesson_resumed` | `LessonViewTracker` | Resume tracking on lesson entry |
| `lesson_navigated` | `LessonFooterNavLink` | Previous / next lesson footer navigation |
| `lesson_completed` | `useWatchDepth` | Emitted once at 95% elapsed watch depth (`source: "video_watch_depth"`, `measurement: "elapsed_time"`) |
| `video_played` | `LessonVideo` | `lesson_slug`, `course_slug`, `provider`, `start_seconds`, `duration_seconds`, `source` (`"deep_link"` or `"poster_click"`) |
| `video_progress` | `useWatchDepth` | Milestones at `25`, `50`, `75`, `95` percent (`measurement: "elapsed_time"`) |
| `search_performed` | `POST /api/search` | `query`, `sort`, `result_count`, `course_count`, `video_result_count`, `lesson_result_count`, `zero_results`, `duration_ms`, `signed_in` |
| `search_failed` | `POST /api/search` | `query`, `sort`, `reason` (`"unconfigured"` or `"upstream"`), `duration_ms`, `signed_in` |
| `search_result_opened` | `ResultCard` | Includes `SearchResultContext` (`query`, `sort`, `resultCount`, rendered 1-based `position`) |

### Wall-Clock Watch Depth (`components/lesson/use-watch-depth.ts`)

Because provider iframes do not expose playback state to the parent page, `useWatchDepth` estimates watch progress using a 5-second (`TICK_MS = 5000`) timer:

- Listens to `document.visibilitychange` so time spent on background tabs does not accrue.
- Measures **elapsed playback only** (not `startSeconds + elapsed`) when computing `percentWatched`, preventing deep-linked search visits (such as `?t=600`) from falsely triggering completion milestones without watching.
- Tags all emitted events with `measurement: "elapsed_time"` so analysts know it is an estimate.

### PostHog Self-Driving Setup

`posthog-self-driving-report.md` documents the project's PostHog Self-driving setup (EU project `249343`), including enabled signal sources (`health_checks`, `error_tracking`, `session_replay`, `conversations`) and 7 scouts (5 built-in plus custom `signals-scout-course-funnel` and `signals-scout-search-quality`).

## 3. Video Embedding (`lib/video.ts` and `components/lesson/lesson-video.tsx`)

Stored `videoUrl` strings are never placed directly into an `<iframe>`. `parseVideoUrl()` validates the HTTPS protocol, allowlisted hostname, and ID format, then `videoEmbedUrl()` constructs a clean provider embed URL:

| Provider | Accepted Hosts | Built Embed URL Format | Start Offset Parameter |
| :--- | :--- | :--- | :--- |
| YouTube | `youtube.com`, `youtube-nocookie.com`, `youtu.be` | `https://www.youtube-nocookie.com/embed/<id>?rel=0&modestbranding=1&playsinline=1` | `start=<seconds>` |
| Vimeo | `vimeo.com`, `player.vimeo.com` | `https://player.vimeo.com/video/<id>?dnt=1` | `#t=<seconds>s` fragment |
| Bunny Stream | `iframe.mediadelivery.net`, `video.bunnycdn.com` | `https://iframe.mediadelivery.net/embed/<library>/<id>?preload=false&responsive=true` | `t=<seconds>` |

`LessonVideo` renders the optimized Sanity thumbnail poster first and only mounts the iframe once the learner clicks play or arrives via a `?t=<seconds>` deep link.

## 4. Design System and Styling (`app/globals.css` and `/design-system`)

VerteX uses Tailwind CSS v4 (`@import "tailwindcss";`) with semantic `@theme` tokens:

- **Primary Accent**: Warm orange scale (`--color-primary-500: #f97316`, hover `--color-primary-600: #ea5a0b`, light tints down to `#ffeee5`).
- **Neutrals and Surfaces**: Slate ink scale (`#0f172a` to `#fafafc`), white cards (`--color-surface: #ffffff`), and a warm editorial canvas (`--color-canvas: #fbf8f5`, `--color-canvas-line: #f0e7e0`).
- **Status Accents**: Lesson indigo badge (`--color-lesson-bg: #eef0fe`, `--color-lesson-fg: #4f46e5`) and success green (`--color-success: #16a34a`).
- **Typography**: `Playfair Display` (`--font-display`) for `text-display-1` (48/56) and `text-display-2` (36/44); `Inter` (`--font-sans`) for headings (`28/36`, `22/30`, `18/26`) and body (`16/24`, `14/20`, `12/16`).
- **Live Reference**: Visiting `/design-system` renders all color swatches, type scales, spacing tokens, radii, shadows, and UI primitives (`Button`, `Badge`, `Card`, `ProgressBar`, `SearchInput`, `Select`, `StatusIndicator`, and card/navigation components).
