import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url'

import { dataset, projectId } from '../env'

// https://www.sanity.io/docs/image-url
/** Preconfigured Sanity image URL builder bound to the app's `projectId` and `dataset`. */
const builder = createImageUrlBuilder({ projectId, dataset })

/**
 * Creates a chainable Sanity image URL builder for a given image asset or reference.
 *
 * @param source - Sanity image object, asset document, or asset reference string.
 * @returns An image URL builder configured for the current project and dataset.
 */
export const urlFor = (source: SanityImageSource) => {
  return builder.image(source)
}
