import { RatingSummary } from "@/components/places/rating-summary";
import { ReviewCard } from "@/components/reviews/review-card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth/session";
import { placePath } from "@/lib/places/paths";
import { listPlaceReviews } from "@/lib/places/queries";
import { buildRatingDistribution } from "@/lib/places/rating-distribution";
import { listOwnReportedReviewIds } from "@/lib/reports/queries";
import { listOwnHelpfulVotes } from "@/lib/reviews/queries";

const skeletonReviewCount = 3;

type PlaceReviewsProps = {
  placeId: string;
  placeSlug: string;
  averageRating: number;
  reviewCount: number;
};

export async function PlaceReviews({
  placeId,
  placeSlug,
  averageRating,
  reviewCount,
}: PlaceReviewsProps) {
  const [reviews, currentUser] = await Promise.all([
    listPlaceReviews(placeId),
    getCurrentUser(),
  ]);
  const reviewIds = reviews.map((review) => review.id);
  const [votedReviewIds, reportedReviewIds] = await Promise.all([
    listOwnHelpfulVotes(reviewIds).then((ids) => new Set(ids)),
    listOwnReportedReviewIds(reviewIds).then((ids) => new Set(ids)),
  ]);
  const distribution = buildRatingDistribution(
    reviews.map((review) => review.rating),
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
      <RatingSummary
        averageRating={averageRating}
        reviewCount={reviewCount}
        distribution={distribution}
      />
      {reviews.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-muted-foreground">
          Todavía no hay reseñas.
        </p>
      ) : (
        <ul className="grid gap-4">
          {reviews.map((review) => (
            <li key={review.id}>
              <ReviewCard
                review={review}
                placeSlug={placeSlug}
                hasVoted={votedReviewIds.has(review.id)}
                hasReported={reportedReviewIds.has(review.id)}
                isSignedIn={currentUser !== null}
                returnPath={placePath(placeSlug)}
                showCommentPreview
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function PlaceReviewsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]"
    >
      <Skeleton className="h-56 rounded-2xl" />
      <div className="grid gap-4">
        {Array.from({ length: skeletonReviewCount }, (_, index) => (
          <div key={index} className="grid gap-3 rounded-xl border p-5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex items-center gap-3 pt-2">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
