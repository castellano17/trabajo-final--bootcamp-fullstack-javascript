import Link from "next/link";

import { RatingStars } from "@/components/places/rating-stars";
import { formatReviewDate } from "@/lib/places/format";
import { placePath } from "@/lib/places/paths";

type ModeratedReviewSummaryProps = {
  review: {
    rating: number;
    body: string;
    createdAt: string;
    authorName: string;
    place: { name: string; slug: string };
  };
};

export function ModeratedReviewSummary({
  review,
}: ModeratedReviewSummaryProps) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={placePath(review.place.slug)}
          className="font-heading text-lg font-bold underline-offset-4 hover:underline"
        >
          {review.place.name}
        </Link>
        <RatingStars rating={review.rating} />
      </div>
      <p className="text-sm text-muted-foreground">
        {review.authorName} ·{" "}
        <time dateTime={review.createdAt}>
          {formatReviewDate(review.createdAt)}
        </time>
      </p>
      <p className="leading-relaxed break-words whitespace-pre-line">
        {review.body}
      </p>
    </div>
  );
}
