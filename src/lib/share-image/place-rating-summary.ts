import { formatRating, formatReviewCount } from "@/lib/places/format";
import type { PlaceDetail } from "@/lib/places/queries";

export function placeRatingSummary({
  average_rating,
  review_count,
}: Pick<PlaceDetail, "average_rating" | "review_count">): string {
  if (review_count === 0) {
    return "Sin reseñas todavía";
  }
  return `${formatRating(average_rating)} · ${formatReviewCount(review_count)}`;
}
