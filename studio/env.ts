/** Sanity API version date used by the Studio and Vision tool. */
export const apiVersion = process.env.SANITY_STUDIO_API_VERSION || '2026-08-15'

/** Sanity project ID loaded from `SANITY_STUDIO_PROJECT_ID`. */
export const projectId = assertValue(
  process.env.SANITY_STUDIO_PROJECT_ID,
  'Missing environment variable: SANITY_STUDIO_PROJECT_ID',
)

/** Sanity dataset name loaded from `SANITY_STUDIO_DATASET`. */
export const dataset = assertValue(
  process.env.SANITY_STUDIO_DATASET,
  'Missing environment variable: SANITY_STUDIO_DATASET',
)

/**
 * Ensures a required Studio environment variable is defined, throwing otherwise.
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
