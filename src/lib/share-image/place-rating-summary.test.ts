import { describe, expect, it } from "vitest";

import { placeRatingSummary } from "@/lib/share-image/place-rating-summary";

describe("placeRatingSummary", () => {
  it("shows the same average and review count as the listing", () => {
    expect(placeRatingSummary({ average_rating: 4.5, review_count: 4 })).toBe(
      "4.5 · 4 reseñas",
    );
    expect(placeRatingSummary({ average_rating: 5, review_count: 1 })).toBe(
      "5.0 · 1 reseña",
    );
  });

  it("says there are no reviews yet when the place has none", () => {
    expect(placeRatingSummary({ average_rating: 0, review_count: 0 })).toBe(
      "Sin reseñas todavía",
    );
  });
});
