![05. Video Ingestion — Transcript Chunking & Seed Pipelines](../public/readme/docs/05-video-ingestion.jpg)

# 05. Video Ingestion and Seeding Pipelines

All content population and transcript processing in VerteX happen offline inside `studio/scripts/`. Neither pipeline runs in the Next.js request path, and neither requires a Sanity write token in `.env.local` because imports authenticate through the Sanity CLI (`sanity dataset import`).

## 1. Sample Content Seeding (`studio/scripts/seed/`)

The seed pipeline generates a complete, realistic catalog for the `production` dataset: **6 categories, 5 instructors, 10 courses, 4 modules per course, and 3 lessons per module (120 lessons total)**, each backed by a real, verified YouTube video.

### Pipeline Files and Roles

| File | Role |
| :--- | :--- |
| `content.mjs` | Hand-authored source of truth for categories, instructors, courses, modules, lessons, Portable Text notes, key points, pro tips, resources, and per-lesson YouTube search phrases. |
| `resolve-videos.mjs` | Searches YouTube public results (`ytInitialData`), filters candidates between 3 minutes (`180s`) and 90 minutes (`5400s`), verifies embeddability via YouTube's public oEmbed endpoint, throttles requests (`1200ms`), and caches results to `videos.json`. |
| `videos.json` | Committed cache of resolved `{ id, title, duration }` records so repeated builds require zero network calls. |
| `build-ndjson.mjs` | Combines `content.mjs` + `videos.json` into `seed.ndjson`. Re-implements Sanity Studio validation rules before writing anything. |
| `seed.ndjson` | Generated NDJSON archive imported into Sanity with `--replace`. |

### Engineering Safeguards in `build-ndjson.mjs`

- **Deterministic IDs and keys**: Document IDs follow `category.<slug>`, `instructor.<slug>`, `course.<slug>`, and `lesson.<slug>`. Array `_key` values are deterministically slugified (with an 8-char SHA-1 suffix when exceeding 60 characters), ensuring `sanity dataset import ... --replace` is idempotent with zero diff noise.
- **Globally unique lesson slugs**: Lesson slugs are prefixed with their parent course slug because `LESSON_BY_SLUG_QUERY` resolves lessons by slug alone.
- **Real Sanity asset uploads**: Images use `_sanityAsset: "image@<url>"` (Picsum for course covers, `i.ytimg.com` poster frames for lesson thumbnails, `randomuser.me` for fictional instructor portraits) so Sanity downloads and hosts them on `cdn.sanity.io` rather than hotlinking at runtime.
- **Pre-import validation**: Because `sanity dataset import` bypasses Studio validation rules, `build-ndjson.mjs` validates field lengths, required properties, and references up front and aborts if any check fails.

### Commands (`studio/`)

```bash
npm run seed:videos   # Resolve missing YouTube videos into videos.json (--force to re-resolve)
npm run seed:build    # Validate and generate scripts/seed/seed.ndjson
npm run seed:import   # Import seed.ndjson into production dataset with --replace
```

## 2. Offline Video Ingestion (`studio/scripts/ingest/`)

The video ingestion pipeline creates one `video` document per unique `lesson.videoUrl` in the Sanity dataset, enabling timestamped AI search across chapters and transcripts.

### Pipeline Files and Roles

| File | Role |
| :--- | :--- |
| `ingest-videos.mjs` | Queries published lesson `videoUrl` values directly from Sanity via CLI (`sanity documents query`), deduplicates URLs, runs provider adapters with `1200ms` throttling, and writes per-video JSON caches to `.cache/`. Supports `--limit=N` and `--force`. |
| `parse-video-url.mjs` | Mirrors the URL-parsing rules in `lib/video.ts` (YouTube, Vimeo, Bunny Stream) and builds deterministic Sanity IDs via `videoDocumentId()` (`video.<provider>-<sanitizedId>`). |
| `providers/youtube.mjs` | Extracts chapter markers from the YouTube watch page (deduplicated by start time) and fetches captions via the YouTube InnerTube `/youtubei/v1/player` endpoint using the iOS client context (preferring human-authored English tracks over auto-generated ASR, parsing both `json3` and timed-text XML). |
| `chunk.mjs` | Decodes HTML entities (up to 3 passes for double-encoded YouTube captions), strips caption markup tags, and merges cues into chunks capped at **45 seconds (`MAX_CHUNK_SECONDS`) or 350 characters (`MAX_CHUNK_CHARS`)**, never splitting mid-cue. |
| `build-ndjson.mjs` | Reads `.cache/*.json`, verifies strict ascending timestamps, valid HTTPS URLs, non-empty chunks, and valid `ingestedAt` timestamps, then writes `scripts/ingest/videos.ndjson`. |

### Key Ingestion Guarantees

- **Dataset-driven**: Reads URLs from live published lessons in Sanity rather than seed files, so hand-authored lessons in Studio are automatically included.
- **No partial or empty documents**: Videos whose captions cannot be retrieved are logged as failures and retried on the next run instead of being cached with empty transcripts.
- **Chapters optional, chunks required**: If a YouTube video has no chapter markers, `chapters` is stored as an empty array and search falls back to `chunks`.
- **Current provider support**: Playback embeds support YouTube, Vimeo, and Bunny Stream, while offline transcript ingestion currently implements YouTube (`PROVIDERS = { youtube, vimeo: null, bunny: null }`). Vimeo and Bunny URLs are reported as skipped until provider adapters with API credentials are added.

### Commands (`studio/`)

```bash
npm run ingest:videos             # Fetch chapters + transcripts for uncached lessons
npm run ingest:videos -- --limit=3 # Smoke test on 3 videos
npm run ingest:build              # Validate .cache/ and write videos.ndjson
npm run ingest:import             # Import videos.ndjson into production with --replace
```

## 3. Context Document Import (`studio/scripts/context/`)

Because `@sanity/context` targets Sanity v6 while the Studio workspace runs `sanity@^5.31.1`, the `sanity.agentContext` document is maintained as `studio/scripts/context/vertex-search.ndjson` and imported directly:

```bash
cd studio
npm run context:import
```

Changes to `groqFilter` or `instructions` take effect on the MCP immediately, while changes to `lib/search/system-prompt.ts` or the cached 5-minute `initial_context` require restarting the Next.js server.
