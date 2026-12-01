import { Award } from "lucide-react";

import type { Badge } from "@/lib/profile/badges";

export function ProfileBadges({ badges }: { badges: Badge[] }) {
  return (
    <section aria-labelledby="profile-badges-heading" className="grid gap-4">
      <h2
        id="profile-badges-heading"
        className="font-heading text-2xl font-bold"
      >
        Insignias
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((badge) => (
          <li
            key={badge.id}
            className="flex items-center gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-rating/15">
              <Award aria-hidden="true" className="size-5 text-rating" />
            </span>
            <span className="grid gap-0.5">
              <span className="font-medium">{badge.label}</span>
              <span className="text-sm text-muted-foreground">
                {badge.description}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
