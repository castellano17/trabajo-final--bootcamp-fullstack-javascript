const ratingFormatter = new Intl.NumberFormat("es-MX", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const reviewDateFormatter = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "long",
});

export function formatRating(rating: number): string {
  return ratingFormatter.format(rating);
}

export function filledStarCount(rating: number): number {
  return Math.round(rating);
}

export function formatReviewCount(reviewCount: number): string {
  return reviewCount === 1 ? "1 reseña" : `${reviewCount} reseñas`;
}

export function formatStarCount(rating: number): string {
  return rating === 1 ? "1 estrella" : `${rating} estrellas`;
}

export function formatReviewDate(isoDate: string): string {
  return reviewDateFormatter.format(new Date(isoDate));
}

export function formatHelpfulCount(helpfulCount: number): string {
  if (helpfulCount === 0) {
    return "Nadie la marcó como útil todavía";
  }
  return helpfulCount === 1
    ? "1 persona la marcó como útil"
    : `${helpfulCount} personas la marcaron como útil`;
}

export function formatReportCount(reportCount: number): string {
  return reportCount === 1 ? "1 denuncia" : `${reportCount} denuncias`;
}
