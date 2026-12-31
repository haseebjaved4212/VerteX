import { SignIn } from "@clerk/nextjs";

/**
 * Catch-all sign-in page rendering Clerk's hosted `<SignIn />` widget centered in the viewport.
 *
 * @returns The rendered sign-in page.
 */
export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <SignIn />
    </div>
  );
}
