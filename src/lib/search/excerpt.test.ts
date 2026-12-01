import { describe, expect, it } from "vitest";

import { searchExcerptMaxLength } from "@/lib/places/config";
import { searchExcerpt } from "@/lib/search/excerpt";

describe("searchExcerpt", () => {
  it("cuts a long review to the excerpt limit, on a word, with an ellipsis", () => {
    const longReview = "Birria jugosa con consomé ".repeat(20).trim();

    const excerpt = searchExcerpt(longReview);

    expect(excerpt.length).toBeLessThanOrEqual(searchExcerptMaxLength);
    expect(excerpt.endsWith("…")).toBe(true);
    expect(longReview.startsWith(excerpt.slice(0, -1))).toBe(true);
    expect(excerpt.at(-2)).not.toBe(" ");
  });

  it("keeps a short review as it is", () => {
    expect(searchExcerpt("Muy rica.")).toBe("Muy rica.");
  });
});
