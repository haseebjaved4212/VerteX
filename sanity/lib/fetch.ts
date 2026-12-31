import "server-only";

import type { QueryParams } from "next-sanity";

import { client } from "./client";

/** Cache tags a Sanity webhook can invalidate. Keep in sync with the document types. */
export const CACHE_TAGS = {
  course: "course",
  lesson: "lesson",
  instructor: "instructor",
  category: "category",
} as const;

/** Default time-based revalidation interval in seconds (1 hour) when no cache tags are passed. */
const ONE_HOUR = 3600;

/** Options accepted by {@link sanityFetch}. */
interface SanityFetchOptions<Params extends QueryParams> {
  /** GROQ query string created via `defineQuery`. */
  query: string;
  /** Optional GROQ query parameters. */
  params?: Params;
  /** Tags to invalidate on demand via `revalidateTag`. Supplying tags disables time revalidation. */
  tags?: string[];
  /** Only used when no tags are given. */
  revalidate?: number | false;
}

/**
 * The single way the web app reads content. Server-only by construction — it pulls in the
 * token-bearing client — and typed by TypeGen through `defineQuery`, so callers get the exact
 * projection shape back without hand-written types.
 *
 * @param options - GROQ query string, optional parameters, cache tags, and revalidation setting.
 * @returns Typed query result fetched from the private Sanity dataset.
 */
export async function sanityFetch<const QueryString extends string>({
  query,
  params = {} as QueryParams,
  tags = [],
  revalidate = ONE_HOUR,
}: SanityFetchOptions<QueryParams> & { query: QueryString }) {
  return client.fetch(query, params, {
    next: {
      revalidate: tags.length ? false : revalidate,
      tags,
    },
  });
}
