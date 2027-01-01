![04. Intelligent Search — Context MCP, OpenAI & Grounding](../public/readme/docs/04-intelligent-search.jpg)

# 04. Intelligent Search and Context MCP

VerteX's defining feature is natural-language search that returns ranked lesson and video-moment cards linking directly to the exact second in a lesson video. Every piece of this pipeline is designed to prevent hallucinated content, protect credentials, and keep latency predictable.

## 1. End-to-End Search Flow

```mermaid
sequenceDiagram
    participant Learner
    participant SearchForm as SearchForm (Client)
    participant SearchPage as /search (Server)
    participant SearchResults as SearchResults (Client)
    participant API as POST /api/search (Server)
    participant MCP as Sanity Context MCP
    participant LLM as OpenAI gpt-5
    participant Sanity as Sanity Dataset (groundHits)

    Learner->>SearchForm: Enters query (or presses Cmd/Ctrl+K)
    SearchForm->>SearchPage: router.push("/search?q=...")
    SearchPage->>SearchResults: Renders with validated query and sort
    SearchResults->>API: POST /api/search { query, sort, distinctId, sessionId }
    API->>MCP: createSearchMcpClient() + fetchInitialContext()
    API->>LLM: generateText(systemPrompt + initialContext, tools, ModelAnswerSchema)
    LLM->>MCP: groq_query #1 (lessons: title, notes, keyPoints)
    LLM->>MCP: groq_query #2 (videos: chapters[].label -> chunks[].text)
    MCP-->>LLM: Real Sanity documents and timestamps
    LLM-->>API: Structured ModelAnswer { reply, hits[] }
    API->>Sanity: groundHits() -> LESSONS_BY_IDS_QUERY
    Sanity-->>API: Verified lesson & course fields
    API-->>SearchResults: Grounded SearchResponse JSON
    SearchResults-->>Learner: VideoResultCard (?t=seconds) & LessonResultCard
```

## 2. Three-Layer Type Contract (`lib/search/types.ts`)

Search data is validated across three strict Zod layers:

1. **Request Layer (`SearchRequestSchema`)**:
   - `query`: trimmed string, 1 to `200` characters (`MAX_QUERY_LENGTH`).
   - `sort`: `"relevance" | "newest" | "duration"` (defaults to `"relevance"`).
   - `distinctId` and `sessionId`: optional client PostHog attribution IDs (max 200 chars each, never used for authorization).
2. **LLM Output Layer (`ModelHitSchema` / `ModelAnswerSchema`)**:
   - The LLM is only permitted to return `reply` (1 to 2 sentences) and `hits[]`, where each hit contains only `lessonId`, `kind` (`"video"` or `"lesson"`), `reason`, `rank` (1-based integer), `startSeconds` (`number | null`), and `momentLabel` (`string | null`).
   - The model never authors titles, slugs, durations, thumbnails, or counts.
3. **Grounded Response Layer (`SearchResponseSchema`)**:
   - Built strictly on the server from Sanity reads (`groundHits`), returning `query`, `sort`, `count`, `courseCount`, `reply`, and `results[]` with verified URLs, course metadata, positional labels, and optional `?t=<seconds>` links.

## 3. Sanity Context MCP Connection (`lib/search/mcp.ts`)

- **HTTPS enforcement**: `searchMcpUrl()` validates that `SANITY_CONTEXT_MCP_URL` is a valid `https://` URL before attaching `Authorization: Bearer <SANITY_API_READ_TOKEN>`.
- **URL format**: `https://api.sanity.io/v2026-03-03/context/mcp/<projectId>/<dataset>/vertex-search`.
- **Schema pre-injection (`fetchInitialContext`)**: Calls `<mcpUrl>/initial-context` and caches the returned dataset schema overview in module scope for 5 minutes (`CACHE_TTL_MS = 300000`). The route then filters out the `initial_context` tool from `mcpClient.tools()` so the model does not waste a tool step re-fetching it.
- **Read-only scope**: `studio/scripts/context/vertex-search.ndjson` defines the `sanity.agentContext` document (`_id: "agentContext.vertex-search"`) with `groqFilter`:
  ```groq
  _type in ["course", "lesson", "instructor", "category", "video"] && !(_id in path("drafts.**"))
  ```
  This ensures draft documents and non-catalog data are never visible to the agent.

## 4. Prompting and Dual-Query Strategy (`lib/search/system-prompt.ts`)

Because LLMs follow inline system prompts more reliably than injected context instructions, the critical GROQ rules live in both `lib/search/system-prompt.ts` and `studio/scripts/context/vertex-search.ndjson`:

- **Two mandatory `groq_query` calls**:
  1. **Lesson topic query**: Matches `title`, `pt::text(notes)`, and `keyPoints` across all `lesson` documents.
  2. **Video moment query**: Matches `chapters[].label` first on `video` documents and falls back to `chunks[].text` only when no chapter matches, taking at most 3 matches per video inside the projection to avoid context overflow. Matched moments are linked back to the lesson where `lesson.videoUrl == video.url`.
- **GROQ OR matching idiom**: In GROQ, `field match ["a*", "b*"]` behaves as logical AND. The prompt instructs the model to use the `count()` idiom for OR matching:
  ```groq
  *[_type == "lesson" && count([
    "cach*", "fetch*", "revalidat*"
  ][^.title match @ || pt::text(^.notes) match @ || ^.keyPoints[] match @]) > 0]
  ```
- **Model execution parameters (`app/api/search/route.ts`)**:
  - Model: `process.env.OPENAI_SEARCH_MODEL || "gpt-5"`
  - Tool loop cap: `MAX_STEPS = 6` (`stepCountIs(6)`)
  - Reasoning options: `providerOptions: { openai: { reasoningEffort: "low", textVerbosity: "low" } }` to keep search latency low.
  - Abort handling: Passes `request.signal` so navigating away cancels the LLM call cleanly (returning HTTP 499 without logging an upstream failure).

## 5. Grounding and Deterministic Sorting (`lib/search/ground.ts`)

After `generateText()` returns `output.hits`:

1. **Deduplication and ceiling**: Sorts hits by `rank`, caps at `MAX_RESULTS = 100`, and keeps at most one hit per `lessonId`.
2. **Dataset verification**: Queries Sanity via `LESSONS_BY_IDS_QUERY` for all returned `_id`s.
3. **Dropping invalid hits**: Any hit whose `_id` does not exist in Sanity, lacks a slug/title, or is orphaned from a parent course/module is silently dropped.
4. **Positional label derivation**: Locates the lesson inside `lesson.course.modules` to compute `label` (e.g., `"3.2"`) and `moduleTitle`.
5. **Timestamp enforcement**: A hit becomes `kind: "video"` with `href: "/lessons/<slug>?t=<startSeconds>"` only if `hit.kind === "video"` and `startSeconds >= 0`; otherwise it falls back to `kind: "lesson"` with no `?t=` parameter.
6. **Deterministic sorting**: `sortResults()` handles `"relevance"` (model `rank`), `"duration"` (shortest `durationSeconds` first, tie-broken by `rank`), and `"newest"` (`_createdAt` descending, tie-broken by `rank`).

## 6. Search UI (`app/search/page.tsx` and `components/search/*`)

- **URL as source of truth**: `SearchForm` navigates via `router.push(searchHref(query))`. Changing sort in `SearchResults` calls `router.replace(searchHref(query, next), { scroll: false })`.
- **Remounting on query/sort change**: `app/search/page.tsx` renders `<SearchResults key={`${query}|${sort}`} />` so new searches cleanly reset to the 3-card skeleton loading state.
- **Error isolation**: Upstream errors return generic messages (`"Search is unavailable right now. Please try again."`) with a Retry button; internal error messages or MCP URLs are logged server-side only.
- **Result cards**: `VideoResultCard` shows the lesson thumbnail, timestamp chip (`formatTimestamp(startSeconds)`), and optional `momentLabel`. `LessonResultCard` shows the course icon, lesson badge, and `keyPoints`. Both wrap `ResultCard`, which fires PostHog `search_result_opened` on click.
