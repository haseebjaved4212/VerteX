import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Bell } from "lucide-react";
import { Navbar } from "@/components/nav/navbar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Props for {@link SiteHeader}. */
interface SiteHeaderProps {
  /** href of the nav link to mark as current. */
  activeHref?: string;
  /** Optional CSS classes merged onto the `<header>` element. */
  className?: string;
}

/**
 * Top site header containing the primary navigation bar and Clerk authentication controls
 * (notifications button and user avatar when signed in, or sign-in/sign-up modal triggers when signed out).
 *
 * @param props - Active nav route and optional styling classes.
 * @returns The rendered site `<header>` element.
 */
export function SiteHeader({ activeHref, className }: SiteHeaderProps) {
  return (
    <header
      className={cn(
        "flex min-h-24 flex-wrap items-center justify-between gap-4 border-b border-canvas-line px-6 py-4 sm:px-10 xl:px-15",
        className,
      )}
    >
      <Navbar activeHref={activeHref} />
      <div className="ml-auto flex items-center gap-5">
        <Show when="signed-in">
          <button
            type="button"
            aria-label="Notifications"
            className="rounded-xs text-neutral-900 transition-colors hover:text-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
          >
            <Bell className="size-6" strokeWidth={2} aria-hidden />
          </button>
          <UserButton appearance={{ elements: { avatarBox: "size-10" } }} />
        </Show>
        <Show when="signed-out">
          <SignInButton mode="modal">
            <Button variant="text" size="md">
              Sign in
            </Button>
          </SignInButton>
          <SignUpButton mode="modal">
            <Button size="md">Sign up</Button>
          </SignUpButton>
        </Show>
      </div>
    </header>
  );
}
