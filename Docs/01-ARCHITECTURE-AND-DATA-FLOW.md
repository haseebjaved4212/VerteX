![01. Architecture — Dual-Workspace Data Flow & Caching](../public/readme/docs/01-architecture.jpg)

# 01. Architecture and Data Flow

VerteX separates content authoring, offline video processing, and learner-facing delivery into clear architectural layers. This document explains how those layers interact at runtime and build time.

## 1. Dual-Workspace Architecture

The repository contains two independent Node.js projects with separate `package.json` and `package-lock.json` files:

1. **Web Application (`/`)**: Runs Next.js 16 (`next@16.3.1`) with the App Router. It serves public pages, authenticates users with Clerk, queries Sanity exclusively from the server, runs the AI search backend at `POST /api/search`, and reports product analytics to PostHog.
2. **Sanity Studio (`/studio`)**: Runs Sanity v5 (`sanity@5.31.1`) as a standalone Studio app. It defines the content schema, structures the editorial desk, runs Sanity TypeGen to emit `../sanity.types.ts` for the web app, and houses offline Node.js CLI pipelines under `studio/scripts/`.

### Why the Studio Is Not Embedded

- **Independent deployments**: The Studio can deploy to Sanity hosting (`npm run deploy`) without rebuilding the Next.js app.
- **Context MCP requirement**: Sanity's Context MCP endpoint only serves datasets that have a deployed Studio application (`deployment.appId` is pinned in `studio/sanity.cli.ts`).
- **Dependency isolation**: Studio packages (`styled-components`, `@sanity/vision`, `sanity`) stay out of the web app bundle.

## 2. Server and Client Boundaries

VerteX enforces strict boundaries using the `server-only` package so credentials never leak into browser bundles:

- **Server-only modules**:
  - `sanity/lib/token.ts` reads `SANITY_API_READ_TOKEN`.
  - `sanity/lib/client.ts` creates the authenticated Sanity client (`useCdn: false`, `perspective: "published"`).
  - `sanity/lib/fetch.ts` exposes `sanityFetch()` as the single data-access entry point.
  - `lib/search/mcp.ts` validates `SANITY_CONTEXT_MCP_URL` (HTTPS required) and attaches `Authorization: Bearer <SANITY_API_READ_TOKEN>`.
  - `lib/search/ground.ts` verifies every LLM-returned lesson ID against Sanity.
  - `lib/posthog-server.ts` instantiates `posthog-node` for server-side search telemetry.
- **Client-side modules (`"use client"`)**:
  - Interactive UI components (`SearchForm`, `SearchResults`, `LessonVideo`, `LessonSidebar`, `LessonTabs`, `CourseContent`, `ViewTracker`, `PostHogUserIdentifier`, etc.).
  - Client components never import Sanity tokens, MCP URLs, or OpenAI keys. They only call `/api/search` or emit events through `posthog-js` via the `/ingest` rewrite proxy.

## 3. Caching and Rendering Strategy

All Sanity reads flow through `sanityFetch` in `sanity/lib/fetch.ts`:

```ts
export const CACHE_TAGS = {
  course: "course",
  lesson: "lesson",
  instructor: "instructor",
  category: "category",
} as const;
```

- **Tag-based caching**: When `tags` are supplied (used on `/`, `/courses`, `/courses/[slug]`, `/lessons/[slug]`, and `groundHits()`), `next.revalidate` is set to `false` so entries remain cached until invalidated on demand via `revalidateTag`. When no tags are supplied, a default 1-hour (`3600` seconds) time-based revalidation applies.
- **Static route generation**: Both `app/courses/[slug]/page.tsx` and `app/lessons/[slug]/page.tsx` export `generateStaticParams()` using `COURSE_SLUGS_QUERY` and `LESSON_SLUGS_QUERY`.
- **Dynamic search API**: `app/api/search/route.ts` explicitly sets `runtime = "nodejs"`, `dynamic = "force-dynamic"`, and `maxDuration = 60`.
- **Image delivery**: `next.config.ts` restricts `images.remotePatterns` exclusively to `https://cdn.sanity.io/images/**`, and `sanity/lib/image.ts` builds sized, cropped URLs via `@sanity/image-url`.

## 4. End-to-End Request Lifecycles

### A. Catalog and Course Page Lifecycle

1. Request hits `/` (`app/page.tsx`) or `/courses` (`app/courses/page.tsx`).
2. `proxy.ts` runs `clerkMiddleware()` to attach auth context.
3. The Server Component calls `sanityFetch({ query: COURSES_LIST_QUERY, tags: ["course", "lesson"] })`.
4. Sanity executes the GROQ query, computing `moduleCount`, `lessonCount`, and `durationSeconds` (`math::sum(modules[].lessons[]->duration)`) dynamically.
5. `CourseGrid` renders `CourseCard` items (limited to 3 on `/`, full list on `/courses`).
6. On `/courses` and `/courses/[slug]`, `ViewTracker` fires `catalog_viewed` or `course_viewed` to PostHog on mount.

### B. Lesson Playback and Deep-Link Lifecycle

1. Request hits `/lessons/[slug]` (optionally with `?t=<seconds>`).
2. `app/lessons/[slug]/page.tsx` fetches `LESSON_BY_SLUG_QUERY`, which uses a reverse reference (`*[_type == "course" && references(^._id)][0]`) to load the parent course and its full module/lesson tree.
3. `buildCurriculum()` computes positional labels (such as `2.3` for Module 2, Lesson 3) and identifies `previous` and `next` lessons.
4. `splitLeadParagraph()` extracts the first paragraph of Portable Text `notes` as the subtitle under the lesson title and passes the remaining blocks to `LessonNotes`.
5. `readStartSeconds()` parses and clamps `?t=` between `0` and `lesson.duration`.
6. `parseVideoUrl()` validates the HTTPS host (YouTube, Vimeo, or Bunny Stream) and extracts `{ provider, id }`.
7. `LessonVideo` renders the thumbnail poster first so third-party iframes do not load until play is clicked, unless `startSeconds > 0` (a deep-linked search result), in which case it auto-mounts the iframe at the target timestamp and fires `video_played` with `source: "deep_link"`.
8. While playing, `useWatchDepth()` ticks every 5 seconds (pausing when `document.visibilityState !== "visible"`) and emits `video_progress` at 25%, 50%, 75%, and 95% plus `lesson_completed` at 95%.

### C. Natural-Language AI Search Lifecycle

1. Learner types a query in `SearchForm` (reachable via `Cmd/Ctrl + K` on the home hero or `/search`).
2. Submitting navigates to `/search?q=<query>` (keeping the URL as the single source of truth).
3. `app/search/page.tsx` sanitizes `q` (max 200 chars) and `sort` (`relevance`, `newest`, `duration`), then mounts `<SearchResults key="${query}|${sort}" />`.
4. `SearchResults` sends `POST /api/search` with `{ query, sort, distinctId, sessionId }` and an `AbortController` signal.
5. `app/api/search/route.ts` validates the payload with `SearchRequestSchema`, opens an HTTP MCP client (`createSearchMcpClient()`), fetches the cached schema overview (`fetchInitialContext()`), drops the redundant `initial_context` tool, and calls `generateText()` with OpenAI (`gpt-5` by default, `MAX_STEPS = 6`, `reasoningEffort: "low"`).
6. The LLM executes two GROQ queries via Sanity Context MCP tools: one against `lesson` documents (`title`, `pt::text(notes)`, `keyPoints`) and one against `video` documents (`chapters[].label` first, then `chunks[].text`).
7. The model returns a structured `ModelAnswerSchema` object containing only `lessonId`, `kind`, `reason`, `rank`, `startSeconds`, and `momentLabel`.
8. `groundHits()` queries Sanity with `LESSONS_BY_IDS_QUERY`, drops any unverified or orphaned IDs, constructs real titles, labels, thumbnails, and `?t=` links from Sanity data, and applies deterministic sorting.
9. The server logs `search_performed` (or `search_failed`) to PostHog using the Clerk `userId` if signed in (falling back to client `distinctId`), flushes the event, closes the MCP client, and returns `SearchResponse` JSON.
10. `SearchResults` renders `VideoResultCard` (with timestamp badge and deep-link) or `LessonResultCard` items.

## 5. Middleware and Proxy Configuration

- **`proxy.ts`**: Exports `clerkMiddleware()` from `@clerk/nextjs/server` with a matcher covering all non-static routes, `/(api|trpc)(.*)`, and `/__clerk/:path*`. Note that in Next.js 16, `proxy.ts` serves as the request proxy/middleware entry file.
- **`next.config.ts` rewrites**: Proxies `/ingest/static/:path*`, `/ingest/array/:path*`, and `/ingest/:path*` to PostHog EU endpoints (`https://eu-assets.i.posthog.com` and `https://eu.i.posthog.com`) with `skipTrailingSlashRedirect: true` so client analytics avoid ad-blocker interference.
