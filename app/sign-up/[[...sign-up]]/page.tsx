import { SignUp } from "@clerk/nextjs";

/**
 * Catch-all sign-up page rendering Clerk's hosted `<SignUp />` widget centered in the viewport.
 *
 * @returns The rendered sign-up page.
 */
export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <SignUp />
    </div>
  );
}
