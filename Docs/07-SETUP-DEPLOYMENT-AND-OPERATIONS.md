![07. Setup & Ops — Environment, Scripts & Deployment](../public/readme/docs/07-setup-ops.jpg)

# 07. Setup, Deployment, and Operations

This guide covers environment configuration, local development setup, all available commands, deployment order, security posture, and verified current implementation boundaries.

## 1. Prerequisites

- Node.js (v20+ recommended) and npm
- Git
- A Sanity project with a private `production` dataset (and Sanity CLI authenticated locally)
- A Clerk application
- An OpenAI API key (with access to `gpt-5`, or override via `OPENAI_SEARCH_MODEL`)
- Optional: a PostHog project (EU host configured in `next.config.ts`) for product analytics

## 2. Environment Variables

### Root Web Application (`.env.local` from `.env.example`)

| Variable | Scope | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Public | Yes | Sanity project ID. |
| `NEXT_PUBLIC_SANITY_DATASET` | Public | Yes | Sanity dataset name (e.g., `production`). |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Public | Optional | Defaults to `2026-08-15` in `sanity/env.ts`. |
| `SANITY_API_READ_TOKEN` | Server-only | Yes | Viewer token from `sanity.io/manage` for private dataset reads and Context MCP auth. |
| `SANITY_CONTEXT_MCP_URL` | Server-only | Yes (Search) | HTTPS URL ending in `/vertex-search`: `https://api.sanity.io/v2026-03-03/context/mcp/<projectId>/<dataset>/vertex-search`. |
| `OPENAI_API_KEY` | Server-only | Yes (Search) | OpenAI API key for `POST /api/search`. |
| `OPENAI_SEARCH_MODEL` | Server-only | Optional | Overrides default `gpt-5` model in `app/api/search/route.ts`. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public | Yes | Clerk publishable key. |
| `CLERK_SECRET_KEY` | Server-only | Yes | Clerk secret key. Never prefix with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Public | Yes | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Public | Yes | `/sign-up` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | Public | Yes | `/` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Public | Yes | `/` |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | Public | Optional | PostHog project token (used by client and server). |
| `NEXT_PUBLIC_POSTHOG_HOST` | Public | Optional | PostHog host URL (e.g., `https://eu.i.posthog.com`). |

### Sanity Studio (`studio/.env` from `studio/.env.example`)

| Variable | Scope | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `SANITY_STUDIO_PROJECT_ID` | Studio | Yes | Sanity project ID. |
| `SANITY_STUDIO_DATASET` | Studio | Yes | Sanity dataset name. |
| `SANITY_STUDIO_API_VERSION` | Studio | Optional | Defaults to `2026-08-15` in `studio/env.ts`. |

The Studio never requires an API token in `.env`; CLI commands and Studio logins authenticate interactively.

## 3. Step-by-Step Local Setup

```bash
# 1. Clone and install both workspaces
git clone https://github.com/haseebjaved4212/VerteX.git
cd VerteX
npm install
cd studio && npm install && cd ..

# 2. Configure environment files
cp .env.example .env.local
cp studio/.env.example studio/.env
# Fill in your Sanity, Clerk, OpenAI, and PostHog values

# 3. Deploy Studio (required before Sanity Context MCP will serve the dataset)
cd studio
npm run deploy

# 4. Seed sample courses and import search context
npm run seed:import
npm run context:import

# 5. Ingest YouTube chapters and transcripts for timestamped search
npm run ingest:videos
npm run ingest:build
npm run ingest:import

# 6. Regenerate TypeScript types if schemas or queries change
npm run typegen
cd ..

# 7. Start the Next.js development server
npm run dev
```

## 4. Available Scripts Reference

### Root Workspace (`/`)

- `npm run dev`: Start Next.js 16 dev server.
- `npm run build`: Production build.
- `npm run start`: Start production server.
- `npm run lint`: Run ESLint (`eslint-config-next`).
- `npm run typecheck`: Run `tsc --noEmit`.

### Studio Workspace (`/studio`)

- `npm run dev`: Start local Sanity Studio.
- `npm run build` / `npm run start`: Build and serve Studio locally.
- `npm run deploy`: Deploy Studio application to Sanity hosting.
- `npm run typegen`: Extract schema and regenerate `../sanity.types.ts`.
- `npm run seed:videos` / `npm run seed:build` / `npm run seed:import`: Sample content pipeline.
- `npm run context:import`: Import `scripts/context/vertex-search.ndjson`.
- `npm run ingest:videos` / `npm run ingest:build` / `npm run ingest:import`: Offline video ingestion pipeline.

## 5. Security Architecture

- **No browser-side tokens**: `SANITY_API_READ_TOKEN`, `SANITY_CONTEXT_MCP_URL`, `OPENAI_API_KEY`, and `CLERK_SECRET_KEY` are strictly server-only, enforced by `import "server-only"` in `sanity/lib/token.ts`, `sanity/lib/client.ts`, `sanity/lib/fetch.ts`, `lib/search/mcp.ts`, and `lib/search/ground.ts`.
- **Read-only search route**: `POST /api/search` uses a Viewer token with no write permissions, enforces HTTPS on the MCP endpoint, caps query length at 200 characters, strips internal error details before responding, and grounds every LLM hit against Sanity.
- **Strict embed and image allowlists**: `lib/video.ts` rejects any non-HTTPS or unrecognized video host; `next.config.ts` limits `next/image` remote hosts to `cdn.sanity.io/images/**`.

## 6. Verified Current Implementation Boundaries

Based on direct inspection of the codebase, note the following exact states when extending VerteX:

1. **Instructor routes**: `INSTRUCTORS_LIST_QUERY` and `INSTRUCTOR_BY_SLUG_QUERY` are already authored in `sanity/lib/queries.ts`, and instructor documents exist in Sanity, but no `/instructors` or `/instructors/[slug]` page routes exist in `app/` yet.
2. **Learner progress persistence**: `CourseProgressBar` (`app/courses/[slug]/page.tsx`) and `LessonSidebar` (`app/lessons/[slug]/page.tsx`) currently pass `percentComplete={0}`, and "Continue Learning" links to the first lesson in the course. Lesson completion is currently approximated via `useWatchDepth` (95% elapsed wall-clock time sent to PostHog) rather than persisted in a database.
3. **Vimeo and Bunny ingestion**: Video playback embeds work for YouTube, Vimeo, and Bunny Stream (`lib/video.ts`), while offline chapter/transcript ingestion (`studio/scripts/ingest/ingest-videos.mjs`) currently implements YouTube only (`vimeo: null`, `bunny: null`).
4. **PostHog region coupling**: `next.config.ts` hardcodes PostHog EU rewrites (`eu.i.posthog.com` and `eu-assets.i.posthog.com`); if you use a US PostHog project, update those rewrite destinations accordingly.
