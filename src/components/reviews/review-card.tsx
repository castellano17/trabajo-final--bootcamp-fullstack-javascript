import { MessageCircle, ThumbsUp } from "lucide-react";
import Link from "next/link";

import { CommentList } from "@/components/comments/comment-list";
import { ReportReviewDialog } from "@/components/reports/report-review-dialog";
import { RatingStars } from "@/components/places/rating-stars";
import { HelpfulVoteButton } from "@/components/reviews/helpful-vote-button";
import { ReviewPhotos } from "@/components/reviews/review-photos";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { signInPath } from "@/lib/auth/paths";
import { commentPreviewCount } from "@/lib/comments/config";
import { formatHelpfulCount, formatReviewDate } from "@/lib/places/format";
import { reviewCommentFormPath, reviewPath } from "@/lib/places/paths";
import { publicProfilePath } from "@/lib/profile/paths";
import type { ReviewSummary } from "@/lib/reviews/queries";

type ReviewCardProps = {
  review: ReviewSummary;
  placeSlug: string;
  hasVoted: boolean;
  hasReported: boolean;
  isSignedIn: boolean;
  returnPath: string;
  showCommentPreview?: boolean;
};

type HelpfulVoteProps = Pick<
  ReviewCardProps,
  "review" | "hasVoted" | "isSignedIn" | "returnPath"
>;

function HelpfulVote({
  review,
  hasVoted,
  isSignedIn,
  returnPath,
}: HelpfulVoteProps) {
  if (review.isOwn) {
    return (
      <p className="flex h-7 items-center gap-1.5 text-sm text-muted-foreground">
        <ThumbsUp className="size-3.5" aria-hidden="true" />
        {formatHelpfulCount(review.helpfulCount)}
      </p>
    );
  }

  if (!isSignedIn) {
    return (
      <Button asChild size="sm" variant="outline">
        <Link href={signInPath(returnPath)}>
          <ThumbsUp data-icon="inline-start" aria-hidden="true" />
          Útil ({review.helpfulCount})
        </Link>
      </Button>
    );
  }

  return (
    <HelpfulVoteButton
      reviewId={review.id}
      hasVoted={hasVoted}
      helpfulCount={review.helpfulCount}
    />
  );
}

function CommentPreview({
  review,
  placeSlug,
}: Pick<ReviewCardProps, "review" | "placeSlug">) {
  if (review.recentComments.length === 0) {
    return null;
  }

  return (
    <div className="grid gap-3">
      <CommentList comments={review.recentComments} />
      {review.commentCount > commentPreviewCount && (
        <Link
          href={reviewPath(placeSlug, review.id)}
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Ver los {review.commentCount} comentarios
        </Link>
      )}
    </div>
  );
}

export function ReviewCard({
  review,
  placeSlug,
  hasVoted,
  hasReported,
  isSignedIn,
  returnPath,
  showCommentPreview = false,
}: ReviewCardProps) {
  return (
    <article className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <p className="p-5 leading-relaxed">{review.body}</p>
      <ReviewPhotos
        photos={review.photos}
        authorName={review.author.displayName}
      />
      <footer className="flex items-center justify-between gap-3 border-t bg-muted/50 px-5 py-3 max-sm:flex-col max-sm:items-start">
        <div className="flex items-center gap-3">
          <Link
            href={publicProfilePath(review.author.userId)}
            tabIndex={-1}
            aria-hidden="true"
            className="rounded-full"
          >
            <UserAvatar
              displayName={review.author.displayName}
              avatarUrl={review.author.avatarUrl}
              className="ring-2 ring-primary/20"
            />
          </Link>
          <div className="grid">
            <Link
              href={publicProfilePath(review.author.userId)}
              className="w-fit font-medium underline-offset-4 hover:underline"
            >
              {review.author.displayName}
            </Link>
            <Link
              href={reviewPath(placeSlug, review.id)}
              className="text-xs text-muted-foreground underline-offset-4 hover:underline"
            >
              <time dateTime={review.createdAt}>
                {formatReviewDate(review.createdAt)}
              </time>
            </Link>
          </div>
        </div>
        <RatingStars rating={review.rating} />
      </footer>
      {!review.isHidden && (
        <div className="grid gap-4 border-t px-5 py-4">
          <div className="flex flex-wrap items-start gap-2">
            <HelpfulVote
              review={review}
              hasVoted={hasVoted}
              isSignedIn={isSignedIn}
              returnPath={returnPath}
            />
            <Button asChild size="sm" variant="ghost">
              <Link href={reviewCommentFormPath(placeSlug, review.id)}>
                <MessageCircle data-icon="inline-start" aria-hidden="true" />
                Comentar
              </Link>
            </Button>
            {isSignedIn && !review.isOwn && (
              <div className="ml-auto">
                <ReportReviewDialog
                  reviewId={review.id}
                  hasReported={hasReported}
                />
              </div>
            )}
          </div>
          {showCommentPreview && (
            <CommentPreview review={review} placeSlug={placeSlug} />
          )}
        </div>
      )}
    </article>
  );
}
