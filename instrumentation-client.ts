/**
 * @file Next.js client instrumentation hook that initializes PostHog analytics in the browser.
 * Routes ingestion traffic through `/ingest` (rewritten in `next.config.ts`), enables exception
 * capture, disables surveys, and logs a configuration error in non-production environments when
 * the public PostHog project token or host is missing.
 */

import posthog from "posthog-js";

/** Public PostHog project API token exposed to the browser via env configuration. */
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
/** Public PostHog UI/API host configured via env. */
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

if (!token || !host) {
  if (process.env.NODE_ENV !== "production") {
    console.error(
      "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN or NEXT_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, " +
        "this causes events to be silently missed. This error stops appearing once both variables are configured.",
    );
  }
} else {
  posthog.init(token, {
    api_host: "/ingest",
    ui_host: host,
    defaults: "2026-01-30",
    capture_exceptions: true,
    // Vertex uses PostHog for product analytics only. Surveys are out of scope,
    // and loading the extension only invites blockers to fail the request and
    // log "Could not load surveys script".
    disable_surveys: true,
    debug: process.env.NODE_ENV === "development",
  });
}
