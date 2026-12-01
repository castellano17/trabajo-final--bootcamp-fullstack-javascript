import Link from "next/link";

import { RatingStars } from "@/components/places/rating-stars";
import { formatReviewDate } from "@/lib/places/format";
import { placePath } from "@/lib/places/paths";
import type { ProfileReview } from "@/lib/profile/public-profile";

export function ProfileReviewList({ reviews }: { reviews: ProfileReview[] }) {
  return (
    <section aria-labelledby="profile-reviews-heading" className="grid gap-4">
      <h2
        id="profile-reviews-heading"
        className="font-heading text-2xl font-bold"
      >
        Reseñas
      </h2>
      {reviews.length > 0 ? (
        <ul className="grid gap-4">
          {reviews.map((review) => (
            <li key={review.id}>
              <article className="grid gap-3 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
                <header className="flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={placePath(review.place.slug)}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {review.place.name}
                  </Link>
                  <RatingStars rating={review.rating} />
                </header>
                <p className="leading-relaxed">{review.body}</p>
                <time
                  dateTime={review.createdAt}
                  className="text-xs text-muted-foreground"
                >
                  {formatReviewDate(review.createdAt)}
                </time>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">Todavía no publicó reseñas.</p>
      )}
    </section>
  );
}
