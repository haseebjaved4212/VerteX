/**
 * @file PostCSS configuration for the VerteX web application.
 * Registers the Tailwind CSS v4 PostCSS plugin used during Next.js CSS compilation.
 */

/** PostCSS plugin configuration consumed by Next.js build tooling. */
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
