import Link from "next/link";

import { UserAvatar } from "@/components/user-avatar";
import { formatReviewCount } from "@/lib/places/format";
import { formatReceivedHelpfulVotes } from "@/lib/profile/format";
import { publicProfilePath } from "@/lib/profile/paths";
import type { TopReviewer } from "@/lib/profile/public-profile";

export function TopReviewers({ reviewers }: { reviewers: TopReviewer[] }) {
  if (reviewers.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="top-reviewers-heading"
      className="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-14"
    >
      <h2
        id="top-reviewers-heading"
        className="font-heading text-2xl font-bold sm:text-3xl"
      >
        Reseñadores destacados
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {reviewers.map((reviewer) => (
          <li key={reviewer.userId}>
            <Link
              href={publicProfilePath(reviewer.userId)}
              className="flex h-full items-center gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-shadow outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 lg:flex-col lg:text-center"
            >
              <UserAvatar
                displayName={reviewer.displayName}
                avatarUrl={reviewer.avatarUrl}
                size="lg"
                className="ring-2 ring-primary/20"
              />
              <span className="grid gap-0.5">
                <span className="font-medium">{reviewer.displayName}</span>
                <span className="text-sm text-muted-foreground">
                  {formatReviewCount(reviewer.reviewCount)} ·{" "}
                  {formatReceivedHelpfulVotes(reviewer.helpfulCount)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
