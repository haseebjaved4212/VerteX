<div align="center">
  <br />
    <a href="https://youtu.be/8DfvwZ812dM" target="_blank">
      <img src="public/readme/vertex-banner.jpg" alt="Vertex — AI-Powered Learning Platform Banner">
    </a>
  <br />

  <div>
    <img src="https://img.shields.io/badge/-Next.js-black?style=for-the-badge&logo=nextdotjs&logoColor=white" />
    <img src="https://img.shields.io/badge/-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
    <img src="https://img.shields.io/badge/-Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" />
    <img src="https://img.shields.io/badge/-shadcn/ui-000000?style=for-the-badge&logo=shadcnui&logoColor=white" /><br/>
    <img src="https://img.shields.io/badge/-Sanity-F03E2F?style=for-the-badge&logo=sanity&logoColor=white" />
    <img src="https://img.shields.io/badge/-Clerk-6C47FF?style=for-the-badge&logo=clerk&logoColor=white" />
<img src="https://img.shields.io/badge/-PostHog-8B4513?style=for-the-badge&logo=posthog&logoColor=white" />
    <img src="https://img.shields.io/badge/-CodeRabbit-orange?style=for-the-badge&logo=coderabbit&logoColor=white" />
    
  </div>

</div>









# Vertex

Vertex is an AI-powered learning platform for discovering and watching course
lessons. Learners can search course content with natural-language queries and
open a lesson at the video moment where a topic is explained. Authors manage
the catalog and its structured content in Sanity Studio.

The project is intentionally split into two deployable workspaces:

- The repository root contains the learner-facing Next.js application.
- [`studio/`](studio/) contains the Sanity Studio, schema, seed tooling, and
  offline video-ingestion tooling.

## Contents

- [Documentation](#documentation)
- [Features](#features)
- [Architecture](#architecture)
- [Technology](#technology)
- [Prerequisites](#prerequisites)
- [Local setup](#local-setup)
- [Content workflow](#content-workflow)
- [Search workflow](#search-workflow)
- [Routes](#routes)
- [Environment variables](#environment-variables)
- [Available commands](#available-commands)
- [Security notes](#security-notes)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

## Documentation

Deep-dive technical guides for every layer of the platform live in [`Docs/`](Docs/):

| Guide | Covers |
| :--- | :--- |
| [01. Architecture and Data Flow](Docs/01-ARCHITECTURE-AND-DATA-FLOW.md) | Dual-workspace setup, runtime data flow, and caching |
| [02. File Connections Map](Docs/02-FILE-CONNECTIONS-MAP.md) | End-to-end dependency and module map across the repository |
| [03. Sanity CMS and Content Model](Docs/03-SANITY-CMS-AND-CONTENT-MODEL.md) | Document/object schemas, GROQ queries, and TypeGen |
| [04. Intelligent Search and Context MCP](Docs/04-INTELLIGENT-SEARCH-AND-MCP.md) | Context MCP integration, OpenAI search agent, and grounding |
| [05. Video Ingestion and Seeding Pipelines](Docs/05-VIDEO-INGESTION-AND-SEEDING.md) | Seed catalog generation, transcript chunking, and NDJSON builds |
| [06. Auth, Analytics, Video Playback, and UI System](Docs/06-AUTH-ANALYTICS-AND-UI-SYSTEM.md) | Clerk auth, PostHog telemetry, video embeds, and design system |
| [07. Setup, Deployment, and Operations](Docs/07-SETUP-DEPLOYMENT-AND-OPERATIONS.md) | Environment variables, CLI scripts, deployment, and security |

## Features

- Natural-language search across lesson topics and video moments.
- Search result links that seek directly to a timestamp on the lesson page.
- Course catalog, course detail pages, lesson pages, and instructor pages.
- YouTube, Vimeo, and Bunny video embeds through the provider's own player.
- Clerk authentication with middleware-based route protection.
- Learner progress, completion marks, and resume positions.
- Sanity-powered courses, modules, lessons, instructors, categories, and
  video metadata.
- PostHog analytics for catalog views, lesson views, searches, playback, watch
  depth, and lesson completion.
- A Sanity Studio with deterministic sample-content and video-ingestion tools.

## Architecture

```text
Sanity Studio and dataset
        |
        | structured content, video documents, search context
        v
Next.js App Router application
        |
        +-- public catalog, course, lesson, and instructor pages
        +-- Clerk authentication and protected server routes
        +-- server-only Sanity reads
        +-- server-only Context MCP and OpenAI search route
        +-- client PostHog telemetry
```

### Web application

The root workspace is a Next.js App Router application. Pages read structured
content from Sanity on the server. The `/api/search` route connects to the
Sanity Context MCP and the OpenAI provider, then returns grounded search
results to the search UI.

Progress writes go through server routes. The browser does not write Sanity
content, progress records, or analytics secrets directly.

### Sanity Studio

The Studio is independent from the web app. Its schema includes document types
for courses, lessons, instructors, categories, and videos, plus reusable
objects for modules, resources, chapters, transcript chunks, and learning
outcomes.

The Sanity dataset must have a deployed Studio application before the Context
MCP can serve it. Deploy the Studio separately from the Next.js application.

### Video search data

Video ingestion creates one `video` document per unique video URL. Each
document stores chapter markers and short, timestamped transcript chunks. The
search agent matches chapters first and falls back to transcript chunks when a
chapter does not match. Whole transcripts are not returned in the request
path.

## Technology

- [Next.js 16](https://nextjs.org/) and React 19
- TypeScript
- Tailwind CSS 4
- [Sanity](https://www.sanity.io/) and `next-sanity`
- [Clerk](https://clerk.com/) for authentication
- [PostHog](https://posthog.com/) for product analytics
- Vercel AI SDK, OpenAI, and Sanity Context MCP for grounded search
- Zod for structured-output validation
- Lucide React for interface icons

## Prerequisites

Install the following before starting:

- Node.js and npm
- Git
- A Sanity project and dataset
- A Clerk application
- A PostHog project if analytics are required locally
- An OpenAI API key for intelligent search
- A deployed Sanity Studio application and Context MCP endpoint for search

The root application and the Studio have separate dependency installations.

## Local setup

### 1. Clone and install

```bash
git clone https://github.com/haseebjaved4212/VerteX.git
cd vertex-learning-platform
npm install
cd studio
npm install
cd ..
```

If the cloned directory has a different name, change into that directory
before running the commands above.

### 2. Configure the web application

Copy the root environment template and fill in its values:

```bash
cp .env.example .env.local
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env.local
```

The web application requires Sanity project coordinates, Clerk keys, a
server-side Sanity read token, the Context MCP URL, and an OpenAI key. See
[Environment variables](#environment-variables) for the complete reference.

### 3. Configure the Studio

Copy the Studio template:

```bash
cd studio
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Set `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET` to the same Sanity
project and dataset used by the web application.

### 4. Start both workspaces

Run the web app from the repository root:

```bash
npm run dev
```

Run the Studio in a second terminal:

```bash
cd studio
npm run dev
```

The web app is normally available at `http://localhost:3000`. The Studio URL
is printed by the Sanity CLI.

## Content workflow

### Seed sample content

The seed workflow creates 6 categories, 5 instructors, 10 courses, 40
modules, and 120 lessons for the `production` dataset. It uses deterministic
IDs and imports with `--replace`, so rerunning it is idempotent.

```bash
cd studio
npm run seed:videos
npm run seed:build
npm run seed:import
```

Edit [`studio/scripts/seed/content.mjs`](studio/scripts/seed/content.mjs) to
change the hand-authored catalog. Do not hand-edit generated `seed.ndjson`.
The video resolver caches its results in `videos.json`.

### Ingest video chapters and transcripts

After lessons exist in Sanity, build the internal video documents:

```bash
cd studio
npm run ingest:videos
npm run ingest:build
npm run ingest:import
```

Useful options for the fetch step:

```bash
npm run ingest:videos -- --limit=5
npm run ingest:videos -- --force
```

`--limit` performs a smoke run and `--force` ignores the local cache. The
current ingestion adapter supports YouTube. Vimeo and Bunny playback are
supported by the web app, but they are skipped by ingestion until provider
caption access is configured.

## Search workflow

Search requests follow this path:

1. A learner submits a query on `/search`.
2. The web server calls the Sanity Context MCP and provides the search rules.
3. The agent queries lesson content and internal video documents.
4. Results are validated and returned as lesson or video-moment results.
5. A video-moment result links to `/lessons/[slug]?t=<seconds>`.
6. The lesson page passes the start time to the provider embed.

The search Context document is imported with:

```bash
cd studio
npm run context:import
```

The Context document is configuration, not a replacement for the inline
server prompt. Critical grounding and ranking rules belong in both places.

## Routes

| Route             | Purpose                                      |
| ----------------- | -------------------------------------------- |
| `/`               | Home page and featured course discovery      |
| `/courses`        | Course catalog                               |
| `/courses/[slug]` | Course overview, modules, and progress       |
| `/lessons/[slug]` | Lesson video, notes, resources, and progress |
| `/search?q=...`   | Full search results page                     |
| `/sign-in`        | Clerk sign-in flow                           |
| `/sign-up`        | Clerk sign-up flow                           |
| `/design-system`  | Internal design-system reference             |
| `/api/search`     | Server-side intelligent search endpoint      |

Search URLs may also include `sort`. Lesson URLs may include `t`, the start
time in seconds from a matching video result.

## Environment variables

### Web application (`.env.local`)

| Variable                                          | Scope        | Purpose                               |
| ------------------------------------------------- | ------------ | ------------------------------------- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID`                   | Browser-safe | Sanity project ID                     |
| `NEXT_PUBLIC_SANITY_DATASET`                      | Browser-safe | Sanity dataset name                   |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`               | Browser-safe | Clerk publishable key                 |
| `CLERK_SECRET_KEY`                                | Server only  | Clerk server authentication           |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`                   | Browser-safe | Sign-in route                         |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL`                   | Browser-safe | Sign-up route                         |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | Browser-safe | Sign-in fallback                      |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Browser-safe | Sign-up fallback                      |
| `SANITY_API_READ_TOKEN`                           | Server only  | Viewer token for private Sanity reads |
| `SANITY_CONTEXT_MCP_URL`                          | Server only  | Sanity Context MCP endpoint           |
| `OPENAI_API_KEY`                                  | Server only  | OpenAI key for the search agent       |

### Studio (`studio/.env`)

| Variable                   | Purpose             |
| -------------------------- | ------------------- |
| `SANITY_STUDIO_PROJECT_ID` | Sanity project ID   |
| `SANITY_STUDIO_DATASET`    | Sanity dataset name |

The Studio only needs public project coordinates. Keep tokens and API keys out
of Studio environment files unless a future command explicitly requires one.
Never commit `.env.local`, `.env`, or real credentials.

## Available commands

### Root workspace

| Command             | Purpose                               |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Start Next.js in development mode     |
| `npm run build`     | Create a production build             |
| `npm run start`     | Serve the production build            |
| `npm run lint`      | Run ESLint                            |
| `npm run typecheck` | Run TypeScript without emitting files |

### Studio workspace

Run these from `studio/`:

| Command                  | Purpose                                  |
| ------------------------ | ---------------------------------------- |
| `npm run dev`            | Start Sanity Studio locally              |
| `npm run build`          | Build the Studio                         |
| `npm run start`          | Serve the built Studio                   |
| `npm run deploy`         | Deploy the Studio application            |
| `npm run typegen`        | Extract schema and generate Sanity types |
| `npm run seed:videos`    | Resolve sample lesson videos             |
| `npm run seed:build`     | Build sample-content NDJSON              |
| `npm run seed:import`    | Import sample content into `production`  |
| `npm run context:import` | Import the search Context document       |
| `npm run ingest:videos`  | Fetch cached chapters and transcripts    |
| `npm run ingest:build`   | Build video-document NDJSON              |
| `npm run ingest:import`  | Import video documents into `production` |

## Security notes

- Keep Sanity read and write tokens on the server.
- Expose only `NEXT_PUBLIC_*` values that are designed to be browser-safe.
- Clerk route protection is enforced by Next.js middleware, not client-side
  checks alone.
- The browser never calls the Context MCP or OpenAI directly.
- Progress writes must go through authenticated server routes.
- Do not return complete transcripts or internal video documents as search
  results.
- Keep PostHog private API credentials server-side. The PostHog project key is
  public by design.
- Use a private Sanity dataset for application content.

## Deployment

Deploy the two workspaces independently:

1. Deploy the Studio application with `cd studio && npm run deploy`.
2. Deploy the schema and import the required content and Context document.
3. Configure the root web environment variables in the hosting provider.
4. Deploy the Next.js application with `npm run build` and `npm run start`, or
   through the provider's Next.js integration.
5. Verify authentication, catalog reads, search, video seeking, and progress
   behavior against the deployed dataset.

The Context MCP will not serve the dataset until the Studio application has
been deployed. After changing the inline search prompt, restart the web server
so its cached initial Context is refreshed.

## Troubleshooting

### Missing Sanity environment variable

Confirm that the correct environment file exists in the workspace being run:
`.env.local` for the web app and `studio/.env` for Sanity Studio. Check that
the project ID and dataset match in both files.

### Search returns no results

Confirm that the Context document was imported, the MCP URL is reachable, and
the dataset contains lesson content. Run the video ingestion workflow if
video-moment results are expected. When semantic search is unavailable, the
configured keyword fallback must be used.

### Video results have no useful timestamp

Run `npm run ingest:videos` from `studio/` and inspect its reported failures.
Chapters are preferred; transcript chunks are the fallback. A provider is not
fully supported until both ingestion and playback work.

### Sanity imports fail validation

Rebuild the generated NDJSON instead of editing it directly. The seed and
ingestion builders reproduce the schema validation checks before import.

## Project guidance

See [`AGENTS.md`](AGENTS.md) for the project architecture, data-model rules,
search constraints, security boundaries, and required validation checks.
