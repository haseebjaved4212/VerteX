/** Sanity API version date used by both client queries and image URL generation. */
export const apiVersion =
  process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2026-08-15'

/** Public Sanity dataset name configured via `NEXT_PUBLIC_SANITY_DATASET`. */
export const dataset = assertValue(
  process.env.NEXT_PUBLIC_SANITY_DATASET,
  'Missing environment variable: NEXT_PUBLIC_SANITY_DATASET'
)

/** Public Sanity project ID configured via `NEXT_PUBLIC_SANITY_PROJECT_ID`. */
export const projectId = assertValue(
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  'Missing environment variable: NEXT_PUBLIC_SANITY_PROJECT_ID'
)

/**
 * Ensures a required configuration value is defined, throwing otherwise.
 *
 * @param v - Optional value to validate.
 * @param errorMessage - Error message thrown when `v` is `undefined`.
 * @returns The narrowed, defined value.
 * @throws {Error} When `v` is `undefined`.
 */
function assertValue<T>(v: T | undefined, errorMessage: string): T {
  if (v === undefined) {
    throw new Error(errorMessage)
  }

  return v
}
