import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProfileBadges } from "@/components/profile/profile-badges";
import { ProfileReviewList } from "@/components/profile/profile-review-list";
import { UserAvatar } from "@/components/user-avatar";
import { earnedBadges } from "@/lib/profile/badges";
import { formatMemberSince } from "@/lib/profile/format";
import {
  getProfileReviews,
  getPublicProfile,
} from "@/lib/profile/public-profile";

export async function generateMetadata({
  params,
}: PageProps<"/usuarios/[id]">): Promise<Metadata> {
  const profile = await getPublicProfile((await params).id);
  return profile ? { title: `${profile.displayName} · ReseñIt` } : {};
}

export default async function PublicProfilePage({
  params,
}: PageProps<"/usuarios/[id]">) {
  const profile = await getPublicProfile((await params).id);
  if (!profile) {
    notFound();
  }
  const reviews = await getProfileReviews(profile.id);
  const badges = earnedBadges(profile.stats);

  return (
    <main className="mx-auto grid w-full max-w-4xl flex-1 content-start gap-10 px-4 py-10">
      <header className="flex flex-wrap items-center gap-5">
        <UserAvatar
          displayName={profile.displayName}
          avatarUrl={profile.avatarUrl}
          size="lg"
          className="size-20 ring-4 ring-primary/20"
        />
        <div className="grid gap-1">
          <h1 className="font-heading text-3xl font-bold">
            {profile.displayName}
          </h1>
          <p className="text-muted-foreground">
            Miembro desde {formatMemberSince(profile.memberSince)}
          </p>
        </div>
      </header>
      <dl className="grid max-w-md grid-cols-2 gap-4">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <dt className="text-sm text-muted-foreground">Reseñas</dt>
          <dd className="font-heading text-3xl font-bold">
            {profile.stats.reviewCount}
          </dd>
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <dt className="text-sm text-muted-foreground">
            Votos &quot;útil&quot; recibidos
          </dt>
          <dd className="font-heading text-3xl font-bold">
            {profile.stats.helpfulCount}
          </dd>
        </div>
      </dl>
      {badges.length > 0 && <ProfileBadges badges={badges} />}
      <ProfileReviewList reviews={reviews} />
    </main>
  );
}
