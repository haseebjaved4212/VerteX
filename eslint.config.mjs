/**
 * @file ESLint flat configuration for the VerteX Next.js web application.
 * Combines Next.js Core Web Vitals and TypeScript rules while ignoring build outputs,
 * vendored skill reference bundles, the standalone Sanity Studio workspace, and TypeGen output.
 */

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Flat ESLint config array consumed by the `npm run lint` command. */
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored skill reference bundles — not part of the app.
    "agent/**",
    ".agents/**",
    ".claude/**",
    // Standalone Sanity Studio workspace — has its own toolchain.
    "studio/**",
    // TypeGen output.
    "sanity.types.ts",
  ]),
]);

export default eslintConfig;
