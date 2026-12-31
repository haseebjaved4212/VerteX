import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { PostHogUserIdentifier } from "@/components/posthog/posthog-user-identifier";
import "./globals.css";

/** Inter sans-serif font loaded via Google Fonts and exposed as `--font-inter`. */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/** Playfair Display serif font loaded via Google Fonts and exposed as `--font-playfair`. */
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

/** Default document metadata inherited by all routes under the root layout. */
export const metadata: Metadata = {
  title: "Vertex",
  description:
    "A unified design language for Vertex learning platform. Clean, modern and focused on clarity, consistency and intuitive learning experiences.",
};

/**
 * Root App Router layout wrapping every page with global fonts, Clerk authentication,
 * and client-side PostHog user identification.
 *
 * @param props - Next.js root layout props.
 * @param props.children - Active route segment content.
 * @returns The root HTML document structure.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClerkProvider>
          <PostHogUserIdentifier />
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}