/**
 * @file Clerk request proxy/middleware entrypoint for the Next.js App Router.
 * Attaches Clerk authentication context to page, API, and Clerk internal requests while skipping
 * Next.js internals and static assets so server routes and components can read session state.
 */

import { clerkMiddleware } from "@clerk/nextjs/server";

/** Default Clerk middleware handler applied to matched routes. */
export default clerkMiddleware();

/** Route matcher configuration excluding static assets and Next.js internal paths. */
export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};
