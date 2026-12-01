import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CommentForm } from "@/components/comments/comment-form";
import {
  CommentListSkeleton,
  ReviewComments,
} from "@/components/comments/comment-list";
import { LiveRefresh } from "@/components/realtime/live-refresh";
import { HiddenReviewNotice } from "@/components/reviews/hidden-review-notice";
import { ReviewCard } from "@/components/reviews/review-card";
import { Button } from "@/components/ui/button";
import { signInPath } from "@/lib/auth/paths";
import { getCurrentUser } from "@/lib/auth/session";
import { placePath, reviewPath } from "@/lib/places/paths";
import { findPlaceForRoute } from "@/lib/places/place-route";
import { getPlaceBySlug } from "@/lib/places/queries";
import { placeSlugSchema } from "@/lib/places/schemas";
import { publicProfilePath } from "@/lib/profile/paths";
import { listOwnReportedReviewIds } from "@/lib/reports/queries";
import { getReviewDetail, listOwnHelpfulVotes } from "@/lib/reviews/queries";
import { reviewIdSchema } from "@/lib/reviews/schemas";

type ReviewDetailPageProps = PageProps<"/lugares/[slug]/resenas/[id]">;

export async function generateMetadata({
  params,
}: ReviewDetailPageProps): Promise<Metadata> {
  const { slug, id } = await params;
  if (
    !placeSlugSchema.safeParse(slug).success ||
    !reviewIdSchema.safeParse(id).success
  ) {
    return {};
  }
  const place = await getPlaceBySlug(slug);
  const review = place ? await getReviewDetail(place.id, id) : null;
  if (!place || !review) {
    return {};
  }

  return {
    title: `Reseña de ${review.author.displayName} sobre ${place.name} · ReseñIt`,
  };
}

function SignInToComment({ returnPath }: { returnPath: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed bg-card px-4 py-4">
      <p className="text-muted-foreground">
        Necesitas una cuenta para comentar.
      </p>
      <Button asChild>
        <Link href={signInPath(returnPath)}>Inicia sesión para comentar</Link>
      </Button>
    </div>
  );
}

export default async function ReviewDetailPage({
  params,
}: ReviewDetailPageProps) {
  const { slug, id } = await params;
  const place = await findPlaceForRoute(slug, (placeSlug) =>
    reviewPath(placeSlug, id),
  );
  const review = reviewIdSchema.safeParse(id).success
    ? await getReviewDetail(place.id, id)
    : null;
  if (!review) {
    notFound();
  }

  const [currentUser, votedReviewIds, reportedReviewIds] = await Promise.all([
    getCurrentUser(),
    listOwnHelpfulVotes([review.id]),
    listOwnReportedReviewIds([review.id]),
  ]);
  const detailPath = reviewPath(place.slug, review.id);

  return (
    <main className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-6 px-4 py-10">
      <LiveRefresh
        channelName={`review:${review.id}`}
        events={["UPDATE"]}
        filter={`id=eq.${review.id}`}
      />
      <div className="grid gap-2">
        <Link
          href={placePath(place.slug)}
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {place.name}
        </Link>
        <h1 className="font-heading text-3xl font-bold">
          Reseña de{" "}
          <Link
            href={publicProfilePath(review.author.userId)}
            className="underline-offset-4 hover:underline"
          >
            {review.author.displayName}
          </Link>
        </h1>
      </div>
      {review.isHidden && <HiddenReviewNotice isOwn={review.isOwn} />}
      <ReviewCard
        review={review}
        placeSlug={place.slug}
        hasVoted={votedReviewIds.includes(review.id)}
        hasReported={reportedReviewIds.includes(review.id)}
        isSignedIn={currentUser !== null}
        returnPath={detailPath}
      />
      <section aria-labelledby="comments-heading" className="grid gap-4">
        <h2 id="comments-heading" className="font-heading text-2xl font-bold">
          Comentarios
        </h2>
        <Suspense fallback={<CommentListSkeleton />}>
          <ReviewComments reviewId={review.id} />
        </Suspense>
        {!review.isHidden && (
          <div id="comentar" className="scroll-mt-24">
            {currentUser ? (
              <CommentForm reviewId={review.id} />
            ) : (
              <SignInToComment returnPath={detailPath} />
            )}
          </div>
        )}
      </section>
    </main>
  );
}
