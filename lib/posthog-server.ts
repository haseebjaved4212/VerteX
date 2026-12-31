import { PostHog } from "posthog-node";

/** Module-scoped singleton PostHog server client, lazily initialized on first use. */
let posthogClient: PostHog | null = null;

/**
 * Returns the singleton server-side `PostHog` client configured for immediate flushing
 * (`flushAt: 1`, `flushInterval: 0`), or `null` when required environment variables are missing.
 *
 * @returns The initialized `PostHog` client instance, or `null` if unconfigured.
 */
export function getPostHogClient(): PostHog | null {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      console.error(
        "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN or NEXT_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, " +
          "this causes events to be silently missed. This error stops appearing once both variables are configured.",
      );
    }
    return null;
  }

  if (!posthogClient) {
    posthogClient = new PostHog(token, {
      host,
      flushAt: 1,
      flushInterval: 0,
    });
  }

  return posthogClient;
}
